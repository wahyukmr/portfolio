#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import process from "node:process";

import {
	getGitHead,
	getGitWorktreeStatus,
	resolveGitRepositoryRoot,
	verifySourceArchivePolicy,
} from "../lib/source-archive-policy.mjs";

function printUsage() {
	console.log(`Create a clean source ZIP from the current Git commit.

Usage:
  npm run archive:source -- [--output <path.zip>] [--force]

Options:
  --output <path>  ZIP destination; relative paths are resolved from the repository root.
                   Defaults to ../<repository>-source-<commit>.zip.
  --force          Replace an existing ZIP and its .sha256 sidecar.
  --help           Show this help.

The command requires a clean Git working tree and writes outside the repository.`);
}

function parseArguments(args) {
	const options = { output: undefined, force: false, help: false };

	for (let index = 0; index < args.length; index += 1) {
		const argument = args[index];

		if (argument === "--help" || argument === "-h") {
			options.help = true;
			continue;
		}

		if (argument === "--force") {
			options.force = true;
			continue;
		}

		if (argument === "--output" || argument === "-o") {
			const value = args[index + 1];
			assert(
				value && !value.startsWith("--"),
				"--output requires a file path.",
			);
			options.output = value;
			index += 1;
			continue;
		}

		throw new Error(`Unknown argument: ${argument}`);
	}

	return options;
}

function isPathInside(parentPath, targetPath) {
	const relativePath = path.relative(parentPath, targetPath);
	return (
		relativePath === "" ||
		(!relativePath.startsWith(`..${path.sep}`) &&
			relativePath !== ".." &&
			!path.isAbsolute(relativePath))
	);
}

function resolveThroughExistingAncestor(directoryPath) {
	let currentPath = path.resolve(directoryPath);
	const missingSegments = [];

	while (!existsSync(currentPath)) {
		const parentPath = path.dirname(currentPath);
		assert.notEqual(
			parentPath,
			currentPath,
			"Could not resolve the archive output directory.",
		);
		missingSegments.unshift(path.basename(currentPath));
		currentPath = parentPath;
	}

	return path.join(realpathSync(currentPath), ...missingSegments);
}

function sha256(filePath) {
	return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function runGitArchive(root, outputPath, prefix) {
	execFileSync(
		"git",
		[
			"archive",
			"--format=zip",
			"--worktree-attributes",
			`--prefix=${prefix}/`,
			`--output=${outputPath}`,
			"HEAD",
		],
		{ cwd: root, stdio: "pipe" },
	);
}

function main() {
	const options = parseArguments(process.argv.slice(2));
	if (options.help) {
		printUsage();
		return;
	}

	const root = resolveGitRepositoryRoot(process.cwd());
	const status = getGitWorktreeStatus(root);
	if (status !== "") {
		throw new Error(
			"The Git working tree is not clean. Commit or stash changes " +
				"before creating a source archive.",
		);
	}

	const policy = verifySourceArchivePolicy(root);
	if (!policy.valid) {
		throw new Error(policy.errors.join("\n"));
	}

	const head = getGitHead(root);
	const commitLabel = head.slice(0, 12);
	const repositoryName = path
		.basename(root)
		.replace(/[^A-Za-z0-9._-]+/g, "-")
		.replace(/^-+|-+$/g, "");
	assert(repositoryName, "Could not derive a safe source archive name.");

	const requestedOutput = options.output
		? path.resolve(root, options.output)
		: path.resolve(root, "..", `${repositoryName}-source-${commitLabel}.zip`);
	assert(
		path.extname(requestedOutput).toLowerCase() === ".zip",
		"Source archive output must use the .zip extension.",
	);

	const realRoot = realpathSync(root);
	const outputParent = resolveThroughExistingAncestor(
		path.dirname(requestedOutput),
	);
	const outputPath = path.join(outputParent, path.basename(requestedOutput));
	assert(
		!isPathInside(realRoot, outputPath),
		"Write the source archive outside the repository so it cannot be " +
			"committed accidentally.",
	);
	mkdirSync(outputParent, { recursive: true });

	const checksumPath = `${outputPath}.sha256`;
	for (const destination of [outputPath, checksumPath]) {
		try {
			const metadata = lstatSync(destination);
			assert(
				!metadata.isSymbolicLink(),
				`Refusing to overwrite a symbolic link: ${destination}`,
			);
			assert(
				options.force,
				`Output already exists: ${destination}. Use --force to replace it.`,
			);
			assert(
				metadata.isFile(),
				`Output path is not a regular file: ${destination}`,
			);
		} catch (error) {
			if (error?.code !== "ENOENT") {
				throw error;
			}
		}
	}

	const temporaryDirectory = mkdtempSync(
		path.join(outputParent, `.${path.basename(outputPath)}-`),
	);
	const temporaryArchive = path.join(
		temporaryDirectory,
		path.basename(outputPath),
	);
	const temporaryChecksum = `${temporaryArchive}.sha256`;

	try {
		runGitArchive(root, temporaryArchive, repositoryName);
		const digest = sha256(temporaryArchive);
		writeFileSync(
			temporaryChecksum,
			`${digest}  ${path.basename(outputPath)}\n`,
			{
				encoding: "utf8",
				flag: "wx",
			},
		);

		if (options.force) {
			for (const destination of [outputPath, checksumPath]) {
				try {
					rmSync(destination);
				} catch (error) {
					if (error?.code !== "ENOENT") {
						throw error;
					}
				}
			}
		}

		renameSync(temporaryArchive, outputPath);
		try {
			renameSync(temporaryChecksum, checksumPath);
		} catch (error) {
			rmSync(outputPath, { force: true });
			throw error;
		}

		console.log(`Source archive created: ${outputPath}`);
		console.log(`SHA-256: ${digest}`);
		console.log(`Commit: ${head}`);
		console.log(`Tracked files inspected: ${policy.trackedFileCount}`);
		console.log(`Excluded tracked artifacts: ${policy.excludedTrackedFiles}`);
	} finally {
		rmSync(temporaryDirectory, { recursive: true, force: true });
	}
}

try {
	main();
} catch (error) {
	console.error(`Source archive failed: ${error.message}`);
	process.exitCode = 1;
}
