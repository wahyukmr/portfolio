import { describe, expect, it } from "vitest";

import {
	collectDynamicImportRoots,
	collectStaticImportGraph,
	evaluatePerformanceBudgets,
	findHeroSceneKey,
	formatBytes,
	sumCompressedBytes,
} from "../scripts/lib/performance-budget.mjs";

const fixtureManifest = {
	"index.html": {
		file: "assets/index.js",
		isEntry: true,
		imports: ["shared.js"],
		dynamicImports: ["hero.tsx"],
	},
	"shared.js": {
		file: "assets/shared.js",
		imports: [],
	},
	"hero.tsx": {
		file: "assets/HeroSceneCanvas.js",
		imports: ["three.js"],
		dynamicImports: [],
	},
	"three.js": {
		file: "assets/three.js",
		imports: [],
		dynamicImports: [],
	},
};

describe("performance budget helpers", () => {
	it("walks static imports without pulling dynamic imports into the initial graph", () => {
		const graph = collectStaticImportGraph(fixtureManifest, ["index.html"]);
		expect([...graph].sort()).toEqual(["index.html", "shared.js"]);
	});

	it("collects lazy import roots from the initial graph", () => {
		const initial = collectStaticImportGraph(fixtureManifest, ["index.html"]);
		expect([...collectDynamicImportRoots(fixtureManifest, initial)]).toEqual([
			"hero.tsx",
		]);
	});

	it("recognizes the lazy hero scene from its compiled manifest file", () => {
		const initial = collectStaticImportGraph(fixtureManifest, ["index.html"]);
		const dynamicRoots = collectDynamicImportRoots(fixtureManifest, initial);
		expect(findHeroSceneKey(fixtureManifest, dynamicRoots)).toBe("hero.tsx");
		expect(findHeroSceneKey(fixtureManifest, new Set())).toBeUndefined();
	});

	it("recognizes hashed hero chunks by manifest file or entry name", () => {
		const fileManifest = {
			"src/hero-entry.tsx": {
				file: "assets/HeroSceneCanvas-C8x91p.js",
			},
		};
		expect(
			findHeroSceneKey(fileManifest, new Set(["src/hero-entry.tsx"])),
		).toBe("src/hero-entry.tsx");

		const nameManifest = {
			"src/lazy-entry.tsx": {
				file: "assets/chunk-D4m2.js",
				name: "HeroSceneCanvas",
			},
		};
		expect(
			findHeroSceneKey(nameManifest, new Set(["src/lazy-entry.tsx"])),
		).toBe("src/lazy-entry.tsx");
	});

	it("handles cyclic static imports without revisiting modules", () => {
		const cyclicManifest = {
			a: { imports: ["b"] },
			b: { imports: ["a", "c"] },
			c: { imports: [] },
		};
		expect([...collectStaticImportGraph(cyclicManifest, ["a"])]).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("compresses a deduplicated list of files", () => {
		const buffers = new Map([
			["entry.js", Buffer.from("const portfolio = 'rose signal';".repeat(30))],
			["entry.css", Buffer.from(".hero { display: grid; }".repeat(20))],
		]);
		const result = sumCompressedBytes(
			["entry.js", "entry.css", "entry.js"],
			(filePath: string) => buffers.get(filePath)!,
		);

		expect(result.count).toBe(2);
		expect(result.rawBytes).toBeGreaterThan(0);
		expect(result.gzipBytes).toBeLessThan(result.rawBytes);
		expect(result.brotliBytes).toBeLessThan(result.rawBytes);
	});

	it("reports budget pass and fail states without changing thresholds", () => {
		const checks = evaluatePerformanceBudgets({
			initialJavaScriptGzipBytes: 100,
			initialCssGzipBytes: 100,
			heroSceneJavaScriptGzipBytes: 100,
			largestRasterImageBytes: 100,
			totalFontBytes: 100,
		});
		expect(checks.every((check) => check.status === "pass")).toBe(true);

		const failed = evaluatePerformanceBudgets({
			initialJavaScriptGzipBytes: 10_000_000,
			initialCssGzipBytes: 100,
			heroSceneJavaScriptGzipBytes: 100,
			largestRasterImageBytes: 100,
			totalFontBytes: 100,
		});
		expect(
			failed.find((check) => check.key === "initialJavaScriptGzipBytes")
				?.status,
		).toBe("fail");
	});

	it("marks absent measurements as unavailable instead of passing them", () => {
		const checks = evaluatePerformanceBudgets({});
		expect(checks.every((check) => check.status === "unavailable")).toBe(true);
	});

	it("formats byte values for CI-readable output", () => {
		expect(formatBytes(512)).toBe("512 B");
		expect(formatBytes(2048)).toBe("2.0 KiB");
		expect(formatBytes(Number.NaN)).toBe("n/a");
	});
});
