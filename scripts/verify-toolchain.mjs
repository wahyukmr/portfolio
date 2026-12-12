import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packageJson = JSON.parse(
	readFileSync(path.join(root, "package.json"), "utf8"),
);
const expectedNode = readFileSync(path.join(root, ".nvmrc"), "utf8").trim();
const nodeVersionFile = readFileSync(
	path.join(root, ".node-version"),
	"utf8",
).trim();
const expectedNpm = packageJson.packageManager?.match(/^npm@(.+)$/)?.[1];
const npmUserAgent = process.env.npm_config_user_agent ?? "";
const actualNpm = npmUserAgent.match(/\bnpm\/([^\s]+)/)?.[1];

assert.ok(expectedNode, ".nvmrc must contain the required Node.js version.");
assert.ok(
	expectedNpm,
	'package.json must pin packageManager as "npm@<version>".',
);
assert.equal(
	nodeVersionFile,
	expectedNode,
	".nvmrc and .node-version must contain the same Node.js version.",
);
assert.equal(
	packageJson.engines?.node,
	`>=${expectedNode} <25`,
	"package.json engines.node must match the pinned Node.js major and minimum version.",
);
assert.equal(
	process.versions.node,
	expectedNode,
	`This project requires Node.js ${expectedNode}; found ${process.versions.node}.`,
);
assert.equal(
	actualNpm,
	expectedNpm,
	`This project requires npm ${expectedNpm}; found ${actualNpm ?? "an unknown npm version"}.`,
);

console.log(`Toolchain verified: Node.js ${expectedNode}, npm ${expectedNpm}.`);
