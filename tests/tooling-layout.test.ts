import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const repositoryRoot = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const scriptsRoot = path.join(repositoryRoot, "scripts");

describe("repository tooling layout", () => {
	it("keeps executable CLI entry points under scripts/commands", () => {
		const rootLevelModules = readdirSync(scriptsRoot, {
			withFileTypes: true,
		})
			.filter((entry) => entry.isFile() && entry.name.endsWith(".mjs"))
			.map((entry) => entry.name);

		expect(rootLevelModules).toEqual([]);
	});

	it("routes npm script commands through canonical CLI entry points", () => {
		const packageJson = JSON.parse(
			readFileSync(path.join(repositoryRoot, "package.json"), "utf8"),
		) as { scripts: Record<string, string> };
		const commandPaths = Object.values(packageJson.scripts).flatMap((command) =>
			Array.from(
				command.matchAll(/scripts\/[^\s"';&]+\.mjs/g),
				([match]) => match,
			),
		);

		expect(commandPaths.length).toBeGreaterThan(0);
		for (const commandPath of commandPaths) {
			expect(commandPath).toMatch(/^scripts\/commands\//);
			expect(existsSync(path.join(repositoryRoot, commandPath))).toBe(true);
		}
	});

	it("keeps every CLI entry point referenced by npm or another command", () => {
		const packageJson = JSON.parse(
			readFileSync(path.join(repositoryRoot, "package.json"), "utf8"),
		) as { scripts: Record<string, string> };
		const commandFiles = readdirSync(path.join(scriptsRoot, "commands")).filter(
			(fileName) => fileName.endsWith(".mjs"),
		);
		const commandSources = commandFiles.map((fileName) =>
			readFileSync(path.join(scriptsRoot, "commands", fileName), "utf8"),
		);
		const allToolingSources = [
			...Object.values(packageJson.scripts),
			...commandSources,
		].join("\n");

		expect(commandFiles.length).toBeGreaterThan(0);
		for (const fileName of commandFiles) {
			expect(allToolingSources).toContain(`scripts/commands/${fileName}`);
		}
	});
});
