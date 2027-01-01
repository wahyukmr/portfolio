import { execFileSync, spawnSync } from "node:child_process";

const EXCLUDED_DIRECTORIES = new Set([
	".netlify",
	"build",
	"dist",
	"coverage",
	".react-router",
	".vite",
	".npm",
	".nyc_output",
	".vitest",
	"playwright-report",
	"test-results",
	"blob-report",
	"logs",
	"pids",
	".idea",
	".git",
	"node_modules",
	".cache",
]);

const ROOT_EXCLUDED_PATHS = new Set(["app/generated"]);

const ALLOWED_ENV_EXAMPLES = new Set([".env.example", ".env.sample"]);

export const SOURCE_ARCHIVE_POLICY_PROBES = [
	".netlify/state.json",
	"build/client/index.html",
	"app/generated/projects.ts",
	"dist/index.html",
	"coverage/coverage-final.json",
	"playwright-report/index.html",
	"test-results/results.json",
	"blob-report/index.html",
	"node_modules/example/index.js",
	"nested/node_modules/example/index.js",
	"nested/.git/config",
	".env",
	".env.local",
	".env.production",
	"config/.env.local",
	"config/.env.example",
	".cache/vite/deps/chunk.js",
	"playwright/.cache/trace.zip",
	"nested/build/client/index.html",
	"app/coverage/coverage-final.json",
	"tools/.netlify/state.json",
	"app/.idea/workspace.xml",
	".npm/_cacache/index-v5",
	".nyc_output/coverage.json",
	".vitest/results.json",
	".react-router/types.d.ts",
	".vite/deps/chunk.js",
	"logs/build.log",
	"logs/server-output.txt",
	"pids/dev.pid",
	".DS_Store",
	"app/notes.tmp",
	".idea/workspace.xml",
	"debug.log",
	"src/types.tsbuildinfo",
	"test-results/trace.zip",
	".env.example",
	".env.sample",
	"config/.env.sample",
	"browser.trace.zip",
	"reports/coverage.lcov",
	"docs/previous.bak",
	"app/editor.swp",
	"app/editor.swo",
	".eslintcache",
	"app/.eslintcache",
	".stylelintcache",
	"report.20261231.235959.1234.0.json",
];

/**
 * Return the reason a path must be omitted from a distributable source archive.
 * A null result means the path is source material and may be included.
 */
export function getSourceArchiveExclusionReason(relativePath) {
	if (typeof relativePath !== "string" || relativePath.length === 0) {
		return "invalid archive path";
	}

	const normalizedPath = relativePath.replaceAll("\\", "/");
	const segments = normalizedPath.split("/");
	const fileName = segments.at(-1);

	if (
		normalizedPath.startsWith("/") ||
		/^[A-Za-z]:\//.test(normalizedPath) ||
		segments.some(
			(segment) => segment === "" || segment === "." || segment === "..",
		)
	) {
		return "unsafe or non-relative archive path";
	}

	if (segments.some((segment) => EXCLUDED_DIRECTORIES.has(segment))) {
		return "generated, local, or repository-only directory";
	}

	if (ROOT_EXCLUDED_PATHS.has(segments.slice(0, 2).join("/"))) {
		return "generated application content";
	}

	if (
		(fileName === ".env" || fileName.startsWith(".env.")) &&
		!ALLOWED_ENV_EXAMPLES.has(fileName)
	) {
		return "local environment file may contain secrets";
	}

	if (
		fileName.endsWith(".log") ||
		/^(npm|yarn|pnpm)-debug\.log(?:\.|$)/.test(fileName)
	) {
		return "runtime or package-manager log";
	}

	if (
		fileName.endsWith(".tsbuildinfo") ||
		fileName.endsWith(".trace.zip") ||
		fileName.endsWith(".lcov") ||
		fileName.endsWith(".tmp") ||
		fileName.endsWith(".bak") ||
		fileName.endsWith(".swp") ||
		fileName.endsWith(".swo") ||
		fileName === ".eslintcache" ||
		fileName === ".stylelintcache" ||
		[".DS_Store", "Thumbs.db", "Desktop.ini"].includes(fileName) ||
		/^report\.\d+\.\d+\.\d+\.\d+\.json$/.test(fileName)
	) {
		return "generated tooling or diagnostic artifact";
	}

	return null;
}

/**
 * Inspect the tracked tree and its Git export-ignore attributes. The function
 * accepts already-read values so that the policy itself remains easy to test.
 */
function hasExportIgnoreAttribute(filePath, attributesByPath) {
	if (attributesByPath.get(filePath) === "set") {
		return true;
	}

	const segments = filePath.split("/");
	for (let index = 1; index < segments.length; index += 1) {
		const directoryPath = `${segments.slice(0, index).join("/")}/`;
		if (attributesByPath.get(directoryPath) === "set") {
			return true;
		}
	}

	return false;
}

function getAttributeProbePaths(filePath) {
	const segments = filePath.split("/");
	const directories = segments
		.slice(0, -1)
		.map((_, index) => `${segments.slice(0, index + 1).join("/")}/`);
	return [filePath, ...directories];
}

export function inspectSourceArchivePolicy({ trackedPaths, attributesByPath }) {
	const errors = [];
	let excludedTrackedFiles = 0;

	for (const trackedPath of trackedPaths) {
		const reason = getSourceArchiveExclusionReason(trackedPath);

		if (!reason) {
			continue;
		}

		excludedTrackedFiles += 1;
		if (!hasExportIgnoreAttribute(trackedPath, attributesByPath)) {
			errors.push(
				`Tracked artifact "${trackedPath}" must have the Git export-ignore ` +
					`attribute (${reason}).`,
			);
		}
	}

	for (const probePath of SOURCE_ARCHIVE_POLICY_PROBES) {
		const reason = getSourceArchiveExclusionReason(probePath);

		if (reason && !hasExportIgnoreAttribute(probePath, attributesByPath)) {
			errors.push(
				`Archive policy does not exclude "${probePath}" (${reason}).`,
			);
		}

		if (!reason && hasExportIgnoreAttribute(probePath, attributesByPath)) {
			errors.push(
				`Archive policy must keep the reviewed source example "${probePath}" ` +
					"included.",
			);
		}
	}

	return {
		valid: errors.length === 0,
		trackedFileCount: trackedPaths.length,
		excludedTrackedFiles,
		errors,
	};
}

function parseNullSeparated(value) {
	return value.split("\0").filter(Boolean);
}

function parseGitAttributeTriples(buffer) {
	const values = parseNullSeparated(buffer.toString("utf8"));
	const attributesByPath = new Map();

	if (values.length % 3 !== 0) {
		throw new Error(
			"Git returned an incomplete export-ignore attribute response.",
		);
	}

	for (let index = 0; index < values.length; index += 3) {
		const [filePath, attributeName, attributeValue] = values.slice(
			index,
			index + 3,
		);
		if (attributeName !== "export-ignore") {
			throw new Error(
				`Unexpected Git attribute "${attributeName}" for "${filePath}".`,
			);
		}
		attributesByPath.set(filePath, attributeValue);
	}

	return attributesByPath;
}

function runGit(root, args, options = {}) {
	return execFileSync("git", args, {
		cwd: root,
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
		...options,
	});
}

export function resolveGitRepositoryRoot(cwd) {
	return runGit(cwd, ["rev-parse", "--show-toplevel"]).trim();
}

export function getGitHead(root) {
	return runGit(root, ["rev-parse", "--verify", "HEAD"]).trim();
}

export function getGitWorktreeStatus(root) {
	return runGit(root, ["status", "--porcelain=v1", "--untracked-files=all"]);
}

export function verifySourceArchivePolicy(root) {
	const trackedPaths = parseNullSeparated(runGit(root, ["ls-files", "-z"]));
	const pathsToCheck = [
		...new Set(
			[...trackedPaths, ...SOURCE_ARCHIVE_POLICY_PROBES].flatMap(
				getAttributeProbePaths,
			),
		),
	];
	const attributeInput = Buffer.from(`${pathsToCheck.join("\0")}\0`, "utf8");
	const attributeResult = spawnSync(
		"git",
		["check-attr", "-z", "--stdin", "export-ignore"],
		{
			cwd: root,
			input: attributeInput,
			encoding: "buffer",
			maxBuffer: 64 * 1024 * 1024,
		},
	);

	if (attributeResult.error) {
		throw attributeResult.error;
	}
	if (attributeResult.status !== 0) {
		throw new Error(
			attributeResult.stderr?.toString("utf8").trim() ||
				"Git could not inspect source-archive attributes.",
		);
	}

	return inspectSourceArchivePolicy({
		trackedPaths,
		attributesByPath: parseGitAttributeTriples(attributeResult.stdout),
	});
}
