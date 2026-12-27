import { describe, expect, it } from "vitest";

import {
	evaluateHeroModelBudgets,
	inspectGlb,
	parseGlbDocument,
} from "../scripts/lib/glb-budget.mjs";

function createGlb(document: Record<string, unknown>) {
	const json = Buffer.from(JSON.stringify(document));
	const padding = (4 - (json.byteLength % 4)) % 4;
	const jsonChunk = Buffer.concat([json, Buffer.alloc(padding, 0x20)]);
	const header = Buffer.alloc(12);
	header.writeUInt32LE(0x46546c67, 0);
	header.writeUInt32LE(2, 4);
	header.writeUInt32LE(12 + 8 + jsonChunk.byteLength, 8);
	const chunkHeader = Buffer.alloc(8);
	chunkHeader.writeUInt32LE(jsonChunk.byteLength, 0);
	chunkHeader.writeUInt32LE(0x4e4f534a, 4);
	return Buffer.concat([header, chunkHeader, jsonChunk]);
}

const fixtureDocument = {
	asset: {
		version: "2.0",
		extras: {
			title: "Fixture Operator",
			author: "Example Author",
			source: "https://example.invalid/model",
			license: "CC-BY-4.0",
		},
	},
	accessors: [{ count: 36 }, { count: 6 }],
	meshes: [
		{
			primitives: [
				{ attributes: { POSITION: 0 } },
				{ attributes: { POSITION: 1 }, mode: 5 },
			],
		},
	],
	materials: [{ name: "rose-metal" }],
	textures: [{ source: 0 }],
	images: [{ mimeType: "image/png", bufferView: 0 }],
	nodes: [{ mesh: 0 }],
	animations: [],
};

describe("GLB model budget helpers", () => {
	it("reads the glTF 2.0 JSON document from a binary GLB container", () => {
		expect(parseGlbDocument(createGlb(fixtureDocument))).toMatchObject({
			asset: { version: "2.0" },
		});
	});

	it("counts triangles and reports core model complexity", () => {
		const metrics = inspectGlb(createGlb(fixtureDocument));
		expect(metrics.triangleCount).toBe(16);
		expect(metrics.meshCount).toBe(1);
		expect(metrics.materialCount).toBe(1);
		expect(metrics.textureCount).toBe(1);
		expect(metrics.imageCount).toBe(1);
		expect(metrics.externalResources).toEqual([]);
	});

	it("rejects invalid magic, versions, and broken file lengths", () => {
		const invalidMagic = createGlb(fixtureDocument);
		invalidMagic.writeUInt32LE(0, 0);
		expect(() => parseGlbDocument(invalidMagic)).toThrow(/magic header/i);

		const invalidVersion = createGlb(fixtureDocument);
		invalidVersion.writeUInt32LE(1, 4);
		expect(() => parseGlbDocument(invalidVersion)).toThrow(/version 1/i);

		const invalidLength = createGlb(fixtureDocument);
		invalidLength.writeUInt32LE(100, 8);
		expect(() => parseGlbDocument(invalidLength)).toThrow(/file length/i);
	});

	it("rejects GLBs that request external runtime resources", () => {
		const metrics = inspectGlb(
			createGlb({
				...fixtureDocument,
				images: [{ uri: "https://example.invalid/operator-texture.png" }],
			}),
		);
		const checks = evaluateHeroModelBudgets(metrics);
		expect(
			checks.find((check) => check.key === "externalResources"),
		).toMatchObject({ status: "fail" });
	});

	it("accepts only the runtime extensions configured for the current loader", () => {
		const supported = inspectGlb(
			createGlb({
				...fixtureDocument,
				extensionsUsed: [
					"EXT_meshopt_compression",
					"EXT_texture_webp",
					"KHR_mesh_quantization",
				],
				extensionsRequired: ["EXT_meshopt_compression"],
			}),
		);
		expect(
			evaluateHeroModelBudgets(supported).find(
				(check) => check.key === "runtimeExtensions",
			),
		).toMatchObject({ status: "pass" });

		const unknown = inspectGlb(
			createGlb({
				...fixtureDocument,
				extensionsRequired: ["KHR_materials_pbrSpecularGlossiness"],
			}),
		);
		expect(
			evaluateHeroModelBudgets(unknown).find(
				(check) => check.key === "runtimeExtensions",
			),
		).toMatchObject({ status: "fail" });
	});

	it("requires embedded creator, source, license and title metadata", () => {
		const withoutCredit = inspectGlb(
			createGlb({
				...fixtureDocument,
				asset: { version: "2.0" },
			}),
		);
		expect(
			evaluateHeroModelBudgets(withoutCredit).find(
				(check) => check.key === "attribution",
			),
		).toMatchObject({ status: "fail" });
	});

	it("does not treat missing numeric measurements as passing", () => {
		const checks = evaluateHeroModelBudgets({
			triangleCount: 20,
			meshCount: 1,
			materialCount: 1,
		});
		expect(checks[0].status).toBe("unavailable");
	});

	it("rejects GLB compression extensions without configured decoders", () => {
		const compressed = inspectGlb(
			createGlb({
				...fixtureDocument,
				extensionsRequired: ["KHR_draco_mesh_compression"],
			}),
		);
		const checks = evaluateHeroModelBudgets(compressed);

		const runtimeExtensionCheck = checks.find(
			(check) => check.key === "runtimeExtensions",
		);

		expect(runtimeExtensionCheck).toMatchObject({
			key: "runtimeExtensions",
			status: "fail",
		});
	});

	it("evaluates size and scene-complexity budgets", () => {
		const checks = evaluateHeroModelBudgets({
			fileBytes: 1_500_000,
			triangleCount: 3_000,
			meshCount: 4,
			materialCount: 3,
			externalResources: [],
			runtimeExtensions: [],
			attribution: {
				title: "Test Model",
				author: "Test Author",
				source: "https://example.invalid/model",
				license: "CC-BY-4.0",
			},
		});
		expect(checks.every((check) => check.status === "pass")).toBe(true);

		const overBudget = evaluateHeroModelBudgets({
			fileBytes: 6 * 1024 * 1024,
			triangleCount: 3_000,
			meshCount: 4,
			materialCount: 3,
			externalResources: [],
			runtimeExtensions: [],
			attribution: {
				title: "Test Model",
				author: "Test Author",
				source: "https://example.invalid/model",
				license: "CC-BY-4.0",
			},
		});
		expect(overBudget[0].status).toBe("fail");
	});
});
