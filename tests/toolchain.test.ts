import { describe, expect, it } from "vitest";

import { inspectToolchain } from "../scripts/lib/toolchain.mjs";

const validInput = {
	packageJson: {
		packageManager: "npm@11.19.1",
		engines: { node: ">=24.22.1 <25" },
		devEngines: {
			runtime: { name: "node", version: "24.22.1", onFail: "error" },
			packageManager: { name: "npm", version: "11.19.1", onFail: "error" },
		},
	},
	nvmrc: "24.22.1\n",
	nodeVersionFile: "24.22.1\n",
	nodeVersion: "24.22.1",
	npmUserAgent: "npm/11.19.1 node/v24.22.1 win32 x64",
};

describe("repository toolchain contract", () => {
	it("accepts matching Node.js and npm pins", () => {
		expect(inspectToolchain(validInput)).toMatchObject({
			valid: true,
			expectedNode: "24.22.1",
			expectedNpm: "11.19.1",
			actualNpm: "11.19.1",
			errors: [],
		});
	});

	it("derives the compatible major range from the pinned Node.js version", () => {
		const result = inspectToolchain({
			packageJson: {
				packageManager: "npm@11.19.1",
				engines: { node: ">=26.1.2 <27" },
				devEngines: {
					runtime: { name: "node", version: "26.1.2", onFail: "error" },
					packageManager: {
						name: "npm",
						version: "11.19.1",
						onFail: "error",
					},
				},
			},
			nvmrc: "26.1.2",
			nodeVersionFile: "26.1.2",
			nodeVersion: "26.1.2",
			npmUserAgent: "npm/11.19.1 node/v26.1.2 win32 x64",
		});

		expect(result.valid).toBe(true);
	});

	it("reports every inconsistent version source instead of stopping early", () => {
		const result = inspectToolchain({
			...validInput,
			nodeVersionFile: "24.22.0",
			nodeVersion: "24.22.0",
			npmUserAgent: "npm/10.9.2 node/v24.22.0 win32 x64",
		});

		expect(result.valid).toBe(false);
		expect(result.errors).toEqual(
			expect.arrayContaining([
				".nvmrc and .node-version must contain the same Node.js version.",
				"This project requires Node.js 24.22.1; found 24.22.0.",
				"This project requires npm 11.19.1; found 10.9.2.",
			]),
		);
	});

	it("requires npm's native devEngines contract to match the repository pins", () => {
		const result = inspectToolchain({
			...validInput,
			packageJson: {
				...validInput.packageJson,
				devEngines: {
					runtime: {
						name: "node",
						version: "24.22.0",
						onFail: "error",
					},
					packageManager: {
						name: "npm",
						version: "11.19.0",
						onFail: "error",
					},
				},
			},
		});

		expect(result.errors).toEqual(
			expect.arrayContaining([
				"package.json devEngines.runtime.version must match .nvmrc.",
				"package.json devEngines.packageManager.version must match packageManager.",
			]),
		);
	});

	it("requires npm devEngines to fail closed on version mismatches", () => {
		const result = inspectToolchain({
			...validInput,
			packageJson: {
				...validInput.packageJson,
				devEngines: {
					runtime: { name: "node", version: "24.22.1", onFail: "warn" },
					packageManager: {
						name: "npm",
						version: "11.19.1",
						onFail: "warn",
					},
				},
			},
		});

		expect(result.errors).toEqual(
			expect.arrayContaining([
				'package.json devEngines.runtime.onFail must be "error".',
				'package.json devEngines.packageManager.onFail must be "error".',
			]),
		);
	});
});
