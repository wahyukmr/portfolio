#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import {
	evaluateHeroModelBudgets,
	formatModelMetric,
	HERO_MODEL_BUDGETS,
	inspectGlb,
} from "../lib/glb-budget.mjs";

const ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const MODEL_PATH = path.join(ROOT, "public", "models", "nexus-operator.glb");
const REPORT_PATH = path.join(ROOT, "build", "hero-model-report.json");
const STRICT = process.argv.includes("--strict");

if (!existsSync(MODEL_PATH)) {
	const report = {
		status: "not-installed",
		model: "public/models/nexus-operator.glb",
		note: "Add the licensed GLB from the source listed in public/models/ATTRIBUTION.md.",
		budgets: HERO_MODEL_BUDGETS,
		checks: [],
	};
	mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
	writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
	console.log(
		"Operator GLB: not installed; the procedural character remains active.",
	);
	if (STRICT) process.exitCode = 1;
} else {
	const metrics = inspectGlb(readFileSync(MODEL_PATH));
	const checks = evaluateHeroModelBudgets(metrics);
	const report = {
		status: checks.every((check) => check.status === "pass") ? "pass" : "fail",
		model: "public/models/nexus-operator.glb",
		generatedAt: new Date().toISOString(),
		metrics,
		budgets: HERO_MODEL_BUDGETS,
		checks,
	};
	mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
	writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");

	console.log("\nOperator GLB technical budgets");
	for (const check of checks) {
		const status = check.status.toUpperCase().padEnd(9);
		const actual =
			typeof check.actual === "number"
				? formatModelMetric(check.key, check.actual)
				: String(check.actual);
		const budget =
			typeof check.budget === "number"
				? formatModelMetric(check.key, check.budget)
				: String(check.budget);
		console.log(
			`${status} ${check.label.padEnd(34)} ${actual.padStart(12)} / ${budget}`,
		);
	}
	console.log(
		`Meshes: ${metrics.meshCount}; materials: ${metrics.materialCount}; textures: ${metrics.textureCount}; images: ${metrics.imageCount}; animations: ${metrics.animationCount}`,
	);
	console.log(`Report: ${path.relative(ROOT, REPORT_PATH)}`);

	const failures = checks.filter((check) => check.status !== "pass");
	if (STRICT && failures.length > 0) {
		console.error(`\n${failures.length} operator model budget(s) exceeded.`);
		process.exitCode = 1;
	}
}
