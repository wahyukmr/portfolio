#!/usr/bin/env node

import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import {
	evaluateHeroModelBudgets,
	formatModelMetric,
	HERO_MODEL_BUDGETS,
	inspectGlb,
} from "../lib/glb-budget.mjs";
import {
	collectDynamicImportRoots,
	collectStaticImportGraph,
	evaluatePerformanceBudgets,
	findHeroSceneKey,
	formatBytes,
	PERFORMANCE_BUDGETS,
	sumCompressedBytes,
} from "../lib/performance-budget.mjs";

const ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const OUTPUT_DIR = path.join(ROOT, "build", "client");
const MANIFEST_PATH = path.join(OUTPUT_DIR, ".vite", "manifest.json");
const REPORT_PATH = path.join(ROOT, "build", "performance-budget-report.json");
const HERO_MODEL_PATH = path.join(OUTPUT_DIR, "models", "nexus-operator.glb");
const STRICT = process.argv.includes("--strict");
const IMAGE_EXTENSIONS = new Set([
	".avif",
	".gif",
	".jpeg",
	".jpg",
	".png",
	".webp",
]);
const FONT_EXTENSIONS = new Set([".otf", ".ttf", ".woff", ".woff2"]);

function walkFiles(directory) {
	if (!existsSync(directory)) return [];
	const files = [];
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const absolutePath = path.join(directory, entry.name);
		if (entry.isDirectory()) files.push(...walkFiles(absolutePath));
		else if (entry.isFile()) files.push(absolutePath);
	}
	return files;
}

function readHtmlAssetReferences(html) {
	const references = new Set();
	for (const tag of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
		const source = tag[0];
		const isModuleScript =
			/<script\b/i.test(source) && /\btype=["']module["']/i.test(source);
		const isModulePreload =
			/<link\b/i.test(source) && /\brel=["']modulepreload["']/i.test(source);
		if (!isModuleScript && !isModulePreload) continue;
		const attribute = isModuleScript ? "src" : "href";
		const attributePattern = new RegExp(
			`\\b${attribute}=["']([^"']+)["']`,
			"i",
		);
		const value = source.match(attributePattern)?.[1];
		if (!value) continue;
		const pathname = new URL(value, "https://portfolio.invalid").pathname;
		references.add(pathname.replace(/^\/+/, ""));
	}
	return references;
}

function mapAssetReferencesToManifestKeys(manifest, references) {
	const fileToKey = new Map(
		Object.entries(manifest).map(([key, entry]) => [entry.file, key]),
	);
	return [...references]
		.map((reference) => fileToKey.get(reference))
		.filter((key) => Boolean(key));
}

function getEntryFiles(manifest, keys) {
	const files = new Set();
	for (const key of keys) {
		const entry = manifest[key];
		if (!entry) continue;
		if (entry.file) files.add(entry.file);
		for (const cssFile of entry.css ?? []) files.add(cssFile);
		for (const assetFile of entry.assets ?? []) files.add(assetFile);
	}
	return [...files];
}

function collectAssetStats(files) {
	const images = files.filter((file) =>
		IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase()),
	);
	const fonts = files.filter((file) =>
		FONT_EXTENSIONS.has(path.extname(file).toLowerCase()),
	);
	const imageSizes = images.map((file) => ({
		file,
		bytes: statSync(file).size,
	}));
	return {
		imageCount: images.length,
		fontCount: fonts.length,
		largestRasterImageBytes: Math.max(
			0,
			...imageSizes.map((item) => item.bytes),
		),
		totalFontBytes: fonts.reduce(
			(total, file) => total + statSync(file).size,
			0,
		),
		largestImages: imageSizes
			.sort((left, right) => right.bytes - left.bytes)
			.slice(0, 8)
			.map((item) => ({
				file: path.relative(OUTPUT_DIR, item.file).replaceAll(path.sep, "/"),
				bytes: item.bytes,
			})),
	};
}

function printCheck(check) {
	const actual = formatBytes(check.actual);
	const budget = formatBytes(check.budget);
	const status = check.status.toUpperCase().padEnd(9);
	console.log(
		`${status} ${check.label.padEnd(40)} ${actual.padStart(12)} / ${budget}`,
	);
}

function printModelCheck(check) {
	const actual =
		typeof check.actual === "number"
			? formatModelMetric(check.key, check.actual)
			: String(check.actual);
	const budget =
		typeof check.budget === "number"
			? formatModelMetric(check.key, check.budget)
			: String(check.budget);
	const status = check.status.toUpperCase().padEnd(9);
	console.log(
		`${status} ${check.label.padEnd(40)} ${actual.padStart(12)} / ${budget}`,
	);
}

assert.ok(
	existsSync(OUTPUT_DIR),
	`Production client output not found at ${OUTPUT_DIR}. ` +
		"Run npm run build first.",
);
assert.ok(
	existsSync(MANIFEST_PATH),
	`Vite manifest not found at ${MANIFEST_PATH}. ` +
		"Ensure build.manifest is enabled in vite.config.ts.",
);

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
const homepagePath = path.join(OUTPUT_DIR, "en", "index.html");
assert.ok(existsSync(homepagePath), "Prerendered /en/index.html is missing.");
const html = readFileSync(homepagePath, "utf8");
const references = readHtmlAssetReferences(html);
let initialRoots = mapAssetReferencesToManifestKeys(manifest, references);
if (initialRoots.length === 0) {
	initialRoots = Object.entries(manifest)
		.filter(([, entry]) => entry.isEntry)
		.map(([key]) => key);
}
assert.ok(
	initialRoots.length > 0,
	"Could not identify the homepage JavaScript entry in the Vite manifest.",
);

const initialGraph = collectStaticImportGraph(manifest, initialRoots);
const dynamicRoots = collectDynamicImportRoots(manifest, initialGraph);
const heroSceneKey = findHeroSceneKey(manifest, dynamicRoots);
assert.ok(
	heroSceneKey,
	"The lazy HeroSceneCanvas entry was not found. " +
		"Keep the WebGL scene code-split from the initial route.",
);

const initialFiles = getEntryFiles(manifest, initialGraph);
const heroGraph = collectStaticImportGraph(manifest, [heroSceneKey]);
const heroFiles = getEntryFiles(manifest, heroGraph);
const absolute = (files) => files.map((file) => path.join(OUTPUT_DIR, file));
const initialJs = sumCompressedBytes(
	absolute(initialFiles.filter((file) => file.endsWith(".js"))),
	readFileSync,
);
const initialCss = sumCompressedBytes(
	absolute(initialFiles.filter((file) => file.endsWith(".css"))),
	readFileSync,
);
const heroJs = sumCompressedBytes(
	absolute(heroFiles.filter((file) => file.endsWith(".js"))),
	readFileSync,
);
const assetStats = collectAssetStats(walkFiles(OUTPUT_DIR));

assert.ok(initialJs.count > 0, "The initial route JavaScript graph is empty.");
assert.ok(initialCss.count > 0, "The initial route CSS graph is empty.");
assert.ok(heroJs.count > 0, "The lazy hero scene JavaScript graph is empty.");
assert.ok(
	assetStats.imageCount > 0,
	"No raster image assets were found in the production output.",
);
assert.ok(
	assetStats.fontCount > 0,
	"No font assets were found in the production output.",
);

const metrics = {
	generatedAt: new Date().toISOString(),
	initialJavaScriptGzipBytes: initialJs.gzipBytes,
	initialJavaScriptBrotliBytes: initialJs.brotliBytes,
	initialCssGzipBytes: initialCss.gzipBytes,
	initialCssBrotliBytes: initialCss.brotliBytes,
	heroSceneJavaScriptGzipBytes: heroJs.gzipBytes,
	heroSceneJavaScriptBrotliBytes: heroJs.brotliBytes,
	largestRasterImageBytes: assetStats.largestRasterImageBytes,
	totalFontBytes: assetStats.totalFontBytes,
	initialJavaScriptFiles: initialJs.files.map((file) =>
		path.relative(OUTPUT_DIR, file).replaceAll(path.sep, "/"),
	),
	initialCssFiles: initialCss.files.map((file) =>
		path.relative(OUTPUT_DIR, file).replaceAll(path.sep, "/"),
	),
	heroSceneJavaScriptFiles: heroJs.files.map((file) =>
		path.relative(OUTPUT_DIR, file).replaceAll(path.sep, "/"),
	),
	assets: assetStats,
	budgets: PERFORMANCE_BUDGETS,
};
const checks = evaluatePerformanceBudgets(metrics);
const operatorModel = existsSync(HERO_MODEL_PATH)
	? (() => {
			const modelMetrics = inspectGlb(readFileSync(HERO_MODEL_PATH));
			const modelChecks = evaluateHeroModelBudgets(modelMetrics);
			return {
				status: modelChecks.every((check) => check.status === "pass")
					? "pass"
					: "fail",
				model: "models/nexus-operator.glb",
				metrics: modelMetrics,
				budgets: HERO_MODEL_BUDGETS,
				checks: modelChecks,
			};
		})()
	: {
			status: "not-installed",
			model: "models/nexus-operator.glb",
			budgets: HERO_MODEL_BUDGETS,
			checks: [],
		};
const report = { ...metrics, checks, operatorModel };

mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");

console.log("\nPortfolio production performance budgets");
console.log(`Initial entry roots: ${initialRoots.join(", ")}`);
console.log(`Hero scene root: ${heroSceneKey}`);
for (const check of checks) printCheck(check);
console.log(
	`\nRaster assets: ${assetStats.imageCount}; font assets: ${assetStats.fontCount}`,
);
if (operatorModel.status === "not-installed") {
	console.log(
		"Operator GLB: not installed; procedural character remains active.",
	);
} else {
	console.log(`\nOperator GLB: ${operatorModel.status.toUpperCase()}`);
	for (const check of operatorModel.checks) printModelCheck(check);
}
console.log(`Report: ${path.relative(ROOT, REPORT_PATH)}`);

const failures = [...checks, ...operatorModel.checks].filter(
	(check) => check.status !== "pass",
);
const unavailable = checks.filter((check) => check.status === "unavailable");
if (unavailable.length > 0) {
	console.warn(`\n${unavailable.length} metric(s) could not be calculated.`);
}
if (STRICT && failures.length > 0) {
	console.error(`\n${failures.length} performance budget(s) exceeded.`);
	process.exitCode = 1;
} else if (failures.length > 0) {
	console.warn(
		`\n${failures.length} performance budget(s) exceeded (report-only mode).`,
	);
}
