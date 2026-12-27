#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { inspectToolchain } from "../lib/toolchain.mjs";

const root = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const packageJson = JSON.parse(
	readFileSync(path.join(root, "package.json"), "utf8"),
);
const result = inspectToolchain({
	packageJson,
	nvmrc: readFileSync(path.join(root, ".nvmrc"), "utf8"),
	nodeVersionFile: readFileSync(path.join(root, ".node-version"), "utf8"),
	nodeVersion: process.versions.node,
	npmUserAgent: process.env.npm_config_user_agent,
});

assert.equal(result.valid, true, result.errors.join("\n"));
console.log(
	`Toolchain verified: Node.js ${result.expectedNode}, npm ${result.expectedNpm}.`,
);
