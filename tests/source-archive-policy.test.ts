import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

import {
	getSourceArchiveExclusionReason,
	inspectSourceArchivePolicy,
} from "../scripts/lib/source-archive-policy.mjs";

const projectRoot = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const createArchiveCommand = path.join(
	projectRoot,
	"scripts/commands/create-source-archive.mjs",
);
const verifyArchiveCommand = path.join(
	projectRoot,
	"scripts/commands/verify-source-archive.mjs",
);
const gitAttributes = readFileSync(
	path.join(projectRoot, ".gitattributes"),
	"utf8",
);
const temporaryDirectories: string[] = [];

function createTemporaryDirectory() {
	const directory = mkdtempSync(
		path.join(os.tmpdir(), "portfolio-source-archive-"),
	);
	temporaryDirectories.push(directory);
	return directory;
}

function writeFixtureFile(
	root: string,
	relativePath: string,
	contents: string,
) {
	const filePath = path.join(root, relativePath);
	mkdirSync(path.dirname(filePath), { recursive: true });
	writeFileSync(filePath, contents, "utf8");
}

function initializeGitFixture(root: string) {
	execFileSync("git", ["init", "-q"], { cwd: root });
	execFileSync("git", ["config", "user.name", "Archive Test"], { cwd: root });
	execFileSync(
		"git",
		["config", "user.email", "archive-test@example.invalid"],
		{
			cwd: root,
		},
	);
	execFileSync("git", ["config", "commit.gpgsign", "false"], {
		cwd: root,
	});
	writeFixtureFile(root, ".gitattributes", gitAttributes);
	writeFixtureFile(root, "app/source.ts", "export const source = true;\n");
	writeFixtureFile(root, "docs/guide.md", "# Fixture\n");
	writeFixtureFile(
		root,
		".env.example",
		"VITE_SITE_URL=https://example.invalid\n",
	);
	writeFixtureFile(
		root,
		".env.sample",
		"VITE_SITE_URL=https://example.invalid\n",
	);
	writeFixtureFile(
		root,
		"config/.env.example",
		"VITE_SITE_URL=https://example.invalid\n",
	);
	writeFixtureFile(
		root,
		"config/.env.sample",
		"VITE_SITE_URL=https://example.invalid\n",
	);
	writeFixtureFile(root, ".env.local", "PRIVATE_VALUE=fixture-only\n");
	writeFixtureFile(root, ".netlify/state.json", "{}\n");
	writeFixtureFile(root, "build/client/index.html", "generated\n");
	writeFixtureFile(root, "app/generated/projects.ts", "generated content\n");
	writeFixtureFile(root, "coverage/coverage-final.json", "{}\n");
	writeFixtureFile(root, "playwright-report/index.html", "report\n");
	writeFixtureFile(root, "test-results/results.json", "{}\n");
	writeFixtureFile(
		root,
		"node_modules/example/index.js",
		"module.exports = true;\n",
	);
	execFileSync("git", ["add", "--all"], { cwd: root });
	execFileSync("git", ["commit", "-m", "test: create archive fixture"], {
		cwd: root,
	});
}

function listZipEntries(archivePath: string) {
	const archive = readFileSync(archivePath);
	const minimumEndRecordSize = 22;
	const maximumCommentLength = 65_535;
	const earliestEndRecord = Math.max(
		0,
		archive.length - minimumEndRecordSize - maximumCommentLength,
	);
	let endRecordOffset = -1;

	for (
		let offset = archive.length - minimumEndRecordSize;
		offset >= earliestEndRecord;
		offset -= 1
	) {
		if (archive.readUInt32LE(offset) === 0x06054b50) {
			endRecordOffset = offset;
			break;
		}
	}

	expect(endRecordOffset).toBeGreaterThanOrEqual(0);
	const entryCount = archive.readUInt16LE(endRecordOffset + 10);
	let centralDirectoryOffset = archive.readUInt32LE(endRecordOffset + 16);
	const entryNames: string[] = [];

	for (let index = 0; index < entryCount; index += 1) {
		expect(archive.readUInt32LE(centralDirectoryOffset)).toBe(0x02014b50);
		const fileNameLength = archive.readUInt16LE(centralDirectoryOffset + 28);
		const extraLength = archive.readUInt16LE(centralDirectoryOffset + 30);
		const commentLength = archive.readUInt16LE(centralDirectoryOffset + 32);
		const fileNameStart = centralDirectoryOffset + 46;
		entryNames.push(
			archive.toString("utf8", fileNameStart, fileNameStart + fileNameLength),
		);
		centralDirectoryOffset += 46 + fileNameLength + extraLength + commentLength;
	}

	return entryNames;
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		rmSync(directory, { recursive: true, force: true });
	}
});

describe("source archive path policy", () => {
	it("excludes local state, generated output, and diagnostic artifacts", () => {
		const excludedPaths = [
			".netlify/state.json",
			"build/client/index.html",
			"app/generated/projects.ts",
			"dist/assets/app.js",
			"coverage/coverage-final.json",
			"playwright-report/index.html",
			"test-results/results.json",
			"nested/node_modules/example/index.js",
			"nested/build/client/index.html",
			"app/coverage/coverage-final.json",
			"tools/.netlify/state.json",
			"app/.idea/workspace.xml",
			".env.local",
			"debug.log",
			"app/types.tsbuildinfo",
			"browser.trace.zip",
			".DS_Store",
			"app/notes.tmp",
			".idea/workspace.xml",
			"logs/server-output.txt",
			"pids/dev.pid",
			"reports/coverage.lcov",
			"docs/previous.bak",
			"app/editor.swp",
			"app/editor.swo",
			".eslintcache",
			"app/.eslintcache",
			".stylelintcache",
			"report.20261231.235959.1234.0.json",
		];

		for (const filePath of excludedPaths) {
			expect(getSourceArchiveExclusionReason(filePath), filePath).toBeTruthy();
		}
	});

	it("keeps source, docs, config, and example environment files", () => {
		const includedPaths = [
			"app/routes/home.tsx",
			"docs/security.md",
			"tests/source-archive-policy.test.ts",
			".github/workflows/ci.yml",
			".vscode/settings.json",
			".env.example",
			".env.sample",
		];

		for (const filePath of includedPaths) {
			expect(getSourceArchiveExclusionReason(filePath), filePath).toBeNull();
		}
	});

	it("rejects absolute paths and path traversal", () => {
		expect(getSourceArchiveExclusionReason("/tmp/source.ts")).toContain(
			"unsafe",
		);
		expect(getSourceArchiveExclusionReason("app/../.env.local")).toContain(
			"unsafe",
		);
		expect(getSourceArchiveExclusionReason("C:\\tmp\\source.ts")).toContain(
			"unsafe",
		);
	});

	it("reports a missing export-ignore attribute on a tracked artifact", () => {
		const trackedPaths = [
			".netlify/state.json",
			"app/source.ts",
			".env.example",
		];
		const attributesByPath = new Map<string, string>([
			[".netlify/state.json", "unspecified"],
			["app/source.ts", "unspecified"],
			[".env.example", "unset"],
		]);

		const result = inspectSourceArchivePolicy({
			trackedPaths,
			attributesByPath,
		});

		expect(result.valid).toBe(false);
		expect(result.errors.join("\n")).toContain(".netlify/state.json");
	});

	it("does not allow a parent export-ignore rule to hide environment examples", () => {
		const result = inspectSourceArchivePolicy({
			trackedPaths: ["app/source.ts"],
			attributesByPath: new Map<string, string>([
				["config/", "set"],
				["config/.env.example", "unspecified"],
			]),
		});

		expect(result.valid).toBe(false);
		expect(result.errors.join("\n")).toContain("config/.env.example");
	});

	it("checks staged paths before they become part of HEAD", () => {
		const temporaryRoot = createTemporaryDirectory();
		const repositoryRoot = path.join(temporaryRoot, "fixture-repository");
		mkdirSync(repositoryRoot, { recursive: true });
		initializeGitFixture(repositoryRoot);

		const attributesWithoutNestedLogs = gitAttributes.replace(
			"**/logs/ export-ignore\n",
			"",
		);
		writeFixtureFile(
			repositoryRoot,
			".gitattributes",
			attributesWithoutNestedLogs,
		);
		writeFixtureFile(repositoryRoot, "tools/logs/debug.txt", "local log\n");
		execFileSync("git", ["add", "--all"], { cwd: repositoryRoot });

		const result = spawnSync(process.execPath, [verifyArchiveCommand], {
			cwd: repositoryRoot,
			encoding: "utf8",
		});

		expect(result.status).toBe(1);
		expect(result.stderr).toContain('"tools/logs/debug.txt"');
	});

	it("creates a clean archive without repository metadata or generated files", () => {
		const temporaryRoot = createTemporaryDirectory();
		const repositoryRoot = path.join(temporaryRoot, "fixture-repository");
		const archivePath = path.join(temporaryRoot, "portfolio-source.zip");
		mkdirSync(repositoryRoot, { recursive: true });
		initializeGitFixture(repositoryRoot);

		const result = spawnSync(
			process.execPath,
			[createArchiveCommand, "--output", archivePath],
			{ cwd: repositoryRoot, encoding: "utf8" },
		);

		expect(result.status, result.stderr).toBe(0);
		const entries = listZipEntries(archivePath);
		expect(entries).toContain("fixture-repository/app/source.ts");
		expect(entries).toContain("fixture-repository/docs/guide.md");
		expect(entries).toContain("fixture-repository/.env.example");
		expect(entries).toContain("fixture-repository/.env.sample");
		expect(entries).toContain("fixture-repository/config/.env.example");
		expect(entries).toContain("fixture-repository/config/.env.sample");
		expect(entries.some((entry) => entry.includes(".git/"))).toBe(false);
		expect(entries.some((entry) => entry.includes(".netlify"))).toBe(false);
		expect(entries.some((entry) => entry.includes("build/"))).toBe(false);
		expect(entries.some((entry) => entry.includes("app/generated/"))).toBe(
			false,
		);
		expect(entries.some((entry) => entry.includes("coverage/"))).toBe(false);
		expect(entries.some((entry) => entry.includes("playwright-report/"))).toBe(
			false,
		);
		expect(entries.some((entry) => entry.includes("test-results/"))).toBe(
			false,
		);
		expect(entries.some((entry) => entry.includes("node_modules/"))).toBe(
			false,
		);
		expect(entries).not.toContain("fixture-repository/.env.local");

		const checksumLine = readFileSync(`${archivePath}.sha256`, "utf8").trim();
		const [expectedHash, expectedFileName] = checksumLine.split(/\s+/, 2);
		const actualHash = createHash("sha256")
			.update(readFileSync(archivePath))
			.digest("hex");
		expect(expectedHash).toBe(actualHash);
		expect(expectedFileName).toBe(path.basename(archivePath));
	});

	it("refuses to create an archive inside the repository", () => {
		const temporaryRoot = createTemporaryDirectory();
		const repositoryRoot = path.join(temporaryRoot, "fixture-repository");
		const archivePath = path.join(repositoryRoot, "release", "inside.zip");
		mkdirSync(repositoryRoot, { recursive: true });
		initializeGitFixture(repositoryRoot);

		const result = spawnSync(
			process.execPath,
			[createArchiveCommand, "--output", archivePath],
			{ cwd: repositoryRoot, encoding: "utf8" },
		);

		expect(result.status).toBe(1);
		expect(result.stderr).toContain("outside the repository");
		expect(existsSync(path.dirname(archivePath))).toBe(false);
	});

	it("refuses to archive an uncommitted or untracked working tree", () => {
		const temporaryRoot = createTemporaryDirectory();
		const repositoryRoot = path.join(temporaryRoot, "fixture-repository");
		const archivePath = path.join(temporaryRoot, "dirty-source.zip");
		mkdirSync(repositoryRoot, { recursive: true });
		initializeGitFixture(repositoryRoot);
		writeFixtureFile(repositoryRoot, "untracked-file.txt", "not committed\n");

		const result = spawnSync(
			process.execPath,
			[createArchiveCommand, "--output", archivePath],
			{ cwd: repositoryRoot, encoding: "utf8" },
		);

		expect(result.status).toBe(1);
		expect(result.stderr).toContain("working tree is not clean");
	});
});
