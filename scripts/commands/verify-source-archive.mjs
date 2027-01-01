#!/usr/bin/env node

import assert from "node:assert/strict";
import process from "node:process";

import {
	resolveGitRepositoryRoot,
	verifySourceArchivePolicy,
} from "../lib/source-archive-policy.mjs";

const root = resolveGitRepositoryRoot(process.cwd());
const result = verifySourceArchivePolicy(root);

assert.equal(result.valid, true, result.errors.join("\n"));
console.log(
	`Source archive policy verified: ${result.trackedFileCount} tracked files ` +
		`inspected, ${result.excludedTrackedFiles} excluded by policy.`,
);
