import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";
import { parse } from "yaml";

const repositoryRoot = process.cwd();

async function readRepositoryFile(path: string): Promise<string> {
	return readFile(resolve(repositoryRoot, path), "utf8");
}

function readJson<T>(source: string): T {
	return JSON.parse(source) as T;
}

type PackageManifest = {
	packageManager?: string;
	engines?: { node?: string };
	devEngines?: {
		runtime?: { name?: string; version?: string; onFail?: string };
		packageManager?: { name?: string; version?: string; onFail?: string };
	};
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	overrides?: Record<string, unknown>;
	scripts?: Record<string, string>;
};

type Lockfile = {
	name?: string;
	lockfileVersion?: number;
	packages: Record<
		string,
		{
			resolved?: string;
			integrity?: string;
			inBundle?: boolean;
			version?: string;
		} & Record<string, unknown>
	>;
};

type WorkflowStep = Record<string, unknown> & {
	uses?: string;
	with?: Record<string, unknown>;
};

type Workflow = {
	permissions?: Record<string, string>;
	jobs?: Record<
		string,
		{
			permissions?: Record<string, string>;
			uses?: string;
			steps?: WorkflowStep[];
		}
	>;
};

type DependabotConfig = {
	version?: number;
	updates?: Array<{
		"package-ecosystem"?: string;
		directory?: string;
		"target-branch"?: string;
		schedule?: { interval?: string };
	}>;
};

describe("supply-chain policy", () => {
	test("pins the package manager and runtime used by the lockfile", async () => {
		const manifest = readJson<PackageManifest>(
			await readRepositoryFile("package.json"),
		);

		expect(manifest.packageManager).toBe("npm@11.19.1");
		expect(manifest.engines?.node).toBe(">=24.22.1 <25");
		expect(manifest.devEngines?.runtime).toEqual({
			name: "node",
			version: "24.22.1",
			onFail: "error",
		});
		expect(manifest.devEngines?.packageManager).toEqual({
			name: "npm",
			version: "11.19.1",
			onFail: "error",
		});
		expect((await readRepositoryFile(".nvmrc")).trim()).toBe("24.22.1");
	});

	test("keeps every external lockfile package pinned to the npm registry with integrity", async () => {
		const manifest = readJson<PackageManifest>(
			await readRepositoryFile("package.json"),
		);
		const lockfile = readJson<Lockfile>(
			await readRepositoryFile("package-lock.json"),
		);

		expect(lockfile.lockfileVersion).toBe(3);
		expect(lockfile.packages[""]?.dependencies).toEqual(
			manifest.dependencies ?? {},
		);
		expect(lockfile.packages[""]?.devDependencies).toEqual(
			manifest.devDependencies ?? {},
		);

		const installablePackages = Object.entries(lockfile.packages).filter(
			([path, metadata]) => path !== "" && metadata.inBundle !== true,
		);

		expect(installablePackages.length).toBeGreaterThan(0);
		for (const [path, metadata] of installablePackages) {
			expect(
				metadata.resolved,
				`${path} must have an explicit resolved tarball URL`,
			).toMatch(/^https:\/\/registry\.npmjs\.org\//);
			expect(
				metadata.integrity,
				`${path} must have an integrity checksum`,
			).toMatch(/^sha512-[A-Za-z0-9+/]+={0,2}$/);
		}
	});

	test("keeps every workflow action approved, SHA-pinned, and least-privileged", async () => {
		const workflowDirectory = resolve(repositoryRoot, ".github/workflows");
		const workflowFiles = (await readdir(workflowDirectory)).filter((file) =>
			/\.ya?ml$/i.test(file),
		);
		const approvedActions = new Set([
			"actions/checkout",
			"actions/setup-node",
			"actions/cache",
			"actions/upload-artifact",
		]);
		let remoteStepCount = 0;

		expect(workflowFiles.length).toBeGreaterThan(0);

		for (const workflowFile of workflowFiles) {
			const workflowSource = await readRepositoryFile(
				`.github/workflows/${workflowFile}`,
			);
			const workflow = parse(workflowSource) as Workflow;
			const remoteSteps = Object.values(workflow.jobs ?? {}).flatMap((job) => {
				expect(job.permissions).toEqual({ contents: "read" });
				const reusableWorkflow: WorkflowStep[] = job.uses
					? [{ uses: job.uses }]
					: [];
				const actionSteps = (job.steps ?? []).filter(
					(step) =>
						typeof step.uses === "string" && !step.uses.startsWith("./"),
				);

				return [...reusableWorkflow, ...actionSteps];
			});

			expect(workflow.permissions).toEqual({ contents: "read" });
			expect(remoteSteps.length).toBeGreaterThan(0);
			remoteStepCount += remoteSteps.length;

			for (const step of remoteSteps) {
				const [repository, revision] = step.uses!.split("@");
				expect(approvedActions.has(repository)).toBe(true);
				expect(revision).toMatch(/^[a-f0-9]{40}$/);

				if (repository === "actions/checkout") {
					expect(step.with?.["persist-credentials"]).toBe(false);
				}
			}

			const pinnedLines = workflowSource.match(
				/^\s*uses:\s*[\w.-]+\/[\w.-]+@[a-f0-9]{40}\s+#\s+v\d+\.\d+\.\d+\s*$/gm,
			);
			expect(pinnedLines).toHaveLength(remoteSteps.length);
		}

		expect(remoteStepCount).toBeGreaterThan(0);
	});

	test("applies a three-day release cooldown to npm dependency resolution", async () => {
		const npmConfig = await readRepositoryFile(".npmrc");

		expect(npmConfig).toMatch(/^\s*min-release-age\s*=\s*3\s*$/m);
	});

	test("runs a high-severity npm audit as part of the normal check command", async () => {
		const manifest = readJson<PackageManifest>(
			await readRepositoryFile("package.json"),
		);

		expect(manifest.scripts?.["security:audit"]).toBe(
			"npm audit --audit-level=high",
		);
		expect(manifest.scripts?.check).toContain("npm run security:audit");
	});

	test("keeps audited transitive dependencies on compatible patched releases", async () => {
		const manifest = readJson<PackageManifest>(
			await readRepositoryFile("package.json"),
		);
		const lockfile = readJson<Lockfile>(
			await readRepositoryFile("package-lock.json"),
		);
		const overrides = manifest.overrides as
			| {
					"@tailwindcss/typography"?: Record<string, string>;
					"@typescript-eslint/typescript-estree"?: Record<string, string>;
			  }
			| undefined;

		expect(
			overrides?.["@tailwindcss/typography"]?.["postcss-selector-parser"],
		).toBe("^6.1.6");
		expect(overrides?.["@typescript-eslint/typescript-estree"]?.minimatch).toBe(
			"^11.0.25",
		);
		expect(manifest.devDependencies?.svgo).toBeUndefined();

		const packages = Object.entries(lockfile.packages);
		const packageEntries = (name: string) =>
			packages.filter(
				([path]) =>
					path === `node_modules/${name}` ||
					path.endsWith(`/node_modules/${name}`),
			);
		const isAtLeast = (actual: string | undefined, minimum: string) => {
			if (!actual) return false;
			const actualParts = actual.split(".").map(Number);
			const minimumParts = minimum.split(".").map(Number);
			for (let index = 0; index < 3; index += 1) {
				const difference =
					(actualParts[index] ?? 0) - (minimumParts[index] ?? 0);
				if (difference !== 0) return difference > 0;
			}
			return true;
		};

		const selectorParserEntries = packageEntries("postcss-selector-parser");
		expect(selectorParserEntries.length).toBeGreaterThan(0);
		expect(
			selectorParserEntries.every(([, metadata]) =>
				isAtLeast(metadata.version, "6.1.6"),
			),
		).toBe(true);

		const eslintMinimatchEntries = packageEntries("minimatch").filter(
			([path]) => path.includes("@typescript-eslint/typescript-estree"),
		);
		expect(eslintMinimatchEntries).toHaveLength(1);
		expect(isAtLeast(eslintMinimatchEntries[0]?.[1].version, "11.0.25")).toBe(
			true,
		);

		const globMatcherEntries = packageEntries(
			"@isaacs/nonrecursive-glob-match",
		);
		expect(globMatcherEntries.length).toBeGreaterThan(0);
		expect(
			globMatcherEntries.every(([, metadata]) =>
				isAtLeast(metadata.version, "1.1.11"),
			),
		).toBe(true);

		// SVGO is intentionally not part of this build: the repository has only
		// a few small, reviewed SVG assets. Any future selector/DOM parser in
		// this graph must remain on a patched major line.
		expect(packageEntries("svgo")).toHaveLength(0);
		for (const [dependency, minimum] of [
			["css-select", "7.0.0"],
			["css-what", "8.1.0"],
			["domutils", "4.1.0"],
		] as const) {
			for (const [, metadata] of packageEntries(dependency)) {
				expect(
					isAtLeast(metadata.version, minimum),
					`${dependency} must be at least ${minimum}`,
				).toBe(true);
			}
		}

		const viteConfig = await readRepositoryFile("vite.config.ts");
		expect(viteConfig).toContain(
			"test: /\\.(?:png|jpe?g|gif|tiff|webp|avif)$/i",
		);
	});

	test("keeps Dependabot updates enabled for npm and GitHub Actions on dev", async () => {
		const config = parse(
			await readRepositoryFile(".github/dependabot.yml"),
		) as DependabotConfig;

		expect(config.version).toBe(2);
		for (const ecosystem of ["npm", "github-actions"]) {
			const update = config.updates?.find(
				(candidate) => candidate["package-ecosystem"] === ecosystem,
			);
			expect(update, `${ecosystem} Dependabot update must exist`).toBeDefined();
			expect(update?.directory).toBe("/");
			expect(update?.["target-branch"]).toBe("dev");
			expect(update?.schedule?.interval).toBe("weekly");
		}
	});
});
