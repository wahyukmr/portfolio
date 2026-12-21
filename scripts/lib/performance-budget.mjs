import { brotliCompressSync, gzipSync } from "node:zlib";

const KIB = 1024;

/**
 * Generous, explicit budgets for the current portfolio architecture.
 * These are guardrails, not claims about Core Web Vitals or device performance.
 */
export const PERFORMANCE_BUDGETS = Object.freeze({
	initialJavaScriptGzipBytes: 300 * KIB,
	initialCssGzipBytes: 140 * KIB,
	heroSceneJavaScriptGzipBytes: 360 * KIB,
	largestRasterImageBytes: 550 * KIB,
	totalFontBytes: 420 * KIB,
});

export function collectStaticImportGraph(manifest, roots) {
	const visited = new Set();
	const visit = (key) => {
		if (visited.has(key)) return;
		const entry = manifest[key];
		if (!entry) return;
		visited.add(key);
		for (const dependency of entry.imports ?? []) visit(dependency);
	};
	for (const root of roots) visit(root);
	return visited;
}

export function collectDynamicImportRoots(manifest, initialGraph) {
	const roots = new Set();
	for (const key of initialGraph) {
		for (const dependency of manifest[key]?.dynamicImports ?? []) {
			roots.add(dependency);
		}
	}
	return roots;
}

export function findHeroSceneKey(manifest, dynamicRoots) {
	const heroScenePattern = /hero.?scene.?canvas/i;

	for (const key of dynamicRoots) {
		const entry = manifest[key];
		if (!entry) continue;

		// Vite manifest entries may identify the source in `src`, while fixtures
		// and generated output can expose the compiled chunk through `file`.
		// Check both, plus `name`, so chunk hashing does not affect detection.
		const identifiers = [key, entry.src, entry.file, entry.name];
		if (
			identifiers.some(
				(value) => typeof value === "string" && heroScenePattern.test(value),
			)
		) {
			return key;
		}
	}

	return undefined;
}

export function sumCompressedBytes(filePaths, readFile) {
	let gzipBytes = 0;
	let brotliBytes = 0;
	let rawBytes = 0;
	const files = [...new Set(filePaths)];

	for (const filePath of files) {
		const content = readFile(filePath);
		rawBytes += content.byteLength;
		gzipBytes += gzipSync(content, { level: 9 }).byteLength;
		brotliBytes += brotliCompressSync(content).byteLength;
	}

	return { count: files.length, rawBytes, gzipBytes, brotliBytes, files };
}

export function evaluatePerformanceBudgets(
	metrics,
	budgets = PERFORMANCE_BUDGETS,
) {
	const checks = [
		{
			key: "initialJavaScriptGzipBytes",
			label: "Initial JavaScript (gzip)",
			actual: metrics.initialJavaScriptGzipBytes,
			budget: budgets.initialJavaScriptGzipBytes,
		},
		{
			key: "initialCssGzipBytes",
			label: "Initial CSS (gzip)",
			actual: metrics.initialCssGzipBytes,
			budget: budgets.initialCssGzipBytes,
		},
		{
			key: "heroSceneJavaScriptGzipBytes",
			label: "Lazy hero scene JavaScript (gzip)",
			actual: metrics.heroSceneJavaScriptGzipBytes,
			budget: budgets.heroSceneJavaScriptGzipBytes,
		},
		{
			key: "largestRasterImageBytes",
			label: "Largest raster image (raw)",
			actual: metrics.largestRasterImageBytes,
			budget: budgets.largestRasterImageBytes,
		},
		{
			key: "totalFontBytes",
			label: "Total font assets (raw)",
			actual: metrics.totalFontBytes,
			budget: budgets.totalFontBytes,
		},
	];

	return checks.map((check) => ({
		...check,
		status:
			typeof check.actual !== "number"
				? "unavailable"
				: check.actual <= check.budget
					? "pass"
					: "fail",
	}));
}

export function formatBytes(value) {
	if (!Number.isFinite(value) || value < 0) return "n/a";
	if (value < KIB) return `${value} B`;
	return `${(value / KIB).toFixed(1)} KiB`;
}
