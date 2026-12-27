#!/usr/bin/env node
/* global window, document */

import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const HOST = "127.0.0.1";
const PORT = Number(process.env.PROFILE_PORT ?? 4174);
const ORIGIN = `http://${HOST}:${PORT}`;
const SAMPLE_COUNT = 3;
const SETTLE_MS = 1_800;
const OUTPUT_PATH = path.join(ROOT, "build", "performance-profile.json");

const scenarios = [
	{
		name: "desktop",
		viewport: { width: 1440, height: 900 },
		isMobile: false,
		hasTouch: false,
		routes: [
			"/en",
			"/en/projects",
			"/en/projects/ecommerce-analytics-dashboard",
		],
	},
	{
		name: "mobile",
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
		routes: [
			"/en",
			"/en/projects",
			"/en/projects/ecommerce-analytics-dashboard",
		],
	},
];

function median(values) {
	const sorted = values
		.filter(Number.isFinite)
		.sort((left, right) => left - right);
	if (sorted.length === 0) return null;
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 0
		? (sorted[middle - 1] + sorted[middle]) / 2
		: sorted[middle];
}

async function waitForChildExit(child, timeoutMs) {
	if (child.exitCode !== null || child.signalCode !== null) return true;

	return new Promise((resolve) => {
		const cleanup = () => {
			clearTimeout(timeout);
			child.off("exit", handleExit);
		};
		const handleExit = () => {
			cleanup();
			resolve(true);
		};
		const timeout = setTimeout(() => {
			cleanup();
			resolve(false);
		}, timeoutMs);

		child.once("exit", handleExit);
		if (child.exitCode !== null || child.signalCode !== null) handleExit();
	});
}

async function waitForServer(child) {
	const deadline = Date.now() + 15_000;
	let lastError;
	while (Date.now() < deadline) {
		if (child.exitCode !== null || child.signalCode !== null) {
			throw new Error(
				`Static preview server exited (${child.exitCode ?? child.signalCode}).`,
			);
		}
		try {
			const response = await fetch(`${ORIGIN}/en`, {
				signal: AbortSignal.timeout(1_000),
			});
			if (response.ok) return;
		} catch (error) {
			lastError = error;
		}
		await delay(250);
	}
	const reason = lastError instanceof Error ? lastError.message : "";
	throw new Error(
		`Static preview server did not become ready at ${ORIGIN}. ${reason}`,
	);
}

function installPerformanceObservers() {
	const state = {
		lcp: 0,
		cls: 0,
		longTaskDuration: 0,
		longTaskCount: 0,
	};
	let clsSessionValue = 0;
	let clsSessionStart = 0;
	let previousShiftTime = 0;
	let hasClsSession = false;
	Object.defineProperty(window, "__portfolioPerformance", {
		configurable: false,
		value: state,
	});

	if (typeof PerformanceObserver !== "function") return;
	const supported = PerformanceObserver.supportedEntryTypes ?? [];
	if (supported.includes("largest-contentful-paint")) {
		new PerformanceObserver((list) => {
			for (const entry of list.getEntries()) state.lcp = entry.startTime;
		}).observe({ type: "largest-contentful-paint", buffered: true });
	}
	if (supported.includes("layout-shift")) {
		new PerformanceObserver((list) => {
			for (const entry of list.getEntries()) {
				if (entry.hadRecentInput) continue;
				const startsNewSession =
					!hasClsSession ||
					entry.startTime - previousShiftTime >= 1_000 ||
					entry.startTime - clsSessionStart >= 5_000;
				if (startsNewSession) {
					clsSessionValue = entry.value;
					clsSessionStart = entry.startTime;
					hasClsSession = true;
				} else {
					clsSessionValue += entry.value;
				}
				previousShiftTime = entry.startTime;
				state.cls = Math.max(state.cls, clsSessionValue);
			}
		}).observe({ type: "layout-shift", buffered: true });
	}
	if (supported.includes("longtask")) {
		new PerformanceObserver((list) => {
			for (const entry of list.getEntries()) {
				state.longTaskDuration += entry.duration;
				state.longTaskCount += 1;
			}
		}).observe({ type: "longtask", buffered: true });
	}
}

async function collectSample(browser, scenario, route) {
	const context = await browser.newContext({
		viewport: scenario.viewport,
		isMobile: scenario.isMobile,
		hasTouch: scenario.hasTouch,
		deviceScaleFactor: 1,
		serviceWorkers: "block",
	});
	const page = await context.newPage();
	await page.addInitScript(installPerformanceObservers);

	try {
		const navigationResponse = await page.goto(`${ORIGIN}${route}`, {
			waitUntil: "load",
			timeout: 30_000,
		});
		if (!navigationResponse || !navigationResponse.ok()) {
			throw new Error(
				`${route} returned ${navigationResponse?.status() ?? "no response"}.`,
			);
		}
		await page.evaluate(async () => {
			await document.fonts.ready;
			return true;
		});
		await page.waitForTimeout(SETTLE_MS);

		return await page.evaluate(() => {
			const navigation = performance.getEntriesByType("navigation")[0];
			const resources = performance
				.getEntriesByType("resource")
				.filter((entry) => entry.entryType === "resource")
				.filter((entry) => entry.name.startsWith(window.location.origin));
			const classify = (entry) => {
				const pathname = new URL(entry.name).pathname.toLowerCase();
				if (/\.(m?js)$/.test(pathname)) return "javascript";
				if (/\.css$/.test(pathname)) return "css";
				if (/\.(woff2?|ttf|otf)$/.test(pathname)) return "font";
				if (/\.(avif|gif|jpe?g|png|svg|webp)$/.test(pathname)) return "image";
				return "other";
			};
			const transferByType = {
				javascript: 0,
				css: 0,
				font: 0,
				image: 0,
				other: 0,
			};
			for (const resource of resources) {
				const type = classify(resource);
				transferByType[type] +=
					resource.transferSize || resource.encodedBodySize || 0;
			}
			const observed = window.__portfolioPerformance;
			const hero = document.querySelector(".hero-visual");
			const heroHost = document.querySelector(".hero-scene-host");
			const heroModelResource = resources.find((entry) =>
				new URL(entry.name).pathname.endsWith("/models/nexus-operator.glb"),
			);
			return {
				navigation: {
					ttfbMs: navigation?.responseStart ?? null,
					domContentLoadedMs: navigation?.domContentLoadedEventEnd ?? null,
					loadEventMs: navigation?.loadEventEnd ?? null,
				},
				webVitals: {
					lcpMs: observed?.lcp || null,
					cls: observed?.cls ?? null,
					longTaskDurationMs: observed?.longTaskDuration ?? null,
					longTaskCount: observed?.longTaskCount ?? null,
				},
				resources: {
					count: resources.length,
					transferBytesByType: transferByType,
					transferBytes: Object.values(transferByType).reduce(
						(sum, value) => sum + value,
						0,
					),
				},
				hero: {
					state: hero?.dataset.sceneState ?? "not-present",
					quality: hero?.dataset.sceneQuality ?? "not-present",
					canvasCount: heroHost?.querySelectorAll("canvas").length ?? 0,
					hostVisible: heroHost?.dataset.visible === "true",
					modelTransferBytes:
						heroModelResource?.transferSize ||
						heroModelResource?.encodedBodySize ||
						0,
					modelRequestComplete: Boolean(
						heroModelResource && heroModelResource.responseEnd > 0,
					),
					modelRequestDurationMs:
						heroModelResource && heroModelResource.responseEnd > 0
							? heroModelResource.responseEnd - heroModelResource.startTime
							: null,
				},
			};
		});
	} finally {
		await context.close();
	}
}

function aggregateSamples(samples) {
	const paths = [
		["navigation", "ttfbMs"],
		["navigation", "domContentLoadedMs"],
		["navigation", "loadEventMs"],
		["webVitals", "lcpMs"],
		["webVitals", "cls"],
		["webVitals", "longTaskDurationMs"],
		["webVitals", "longTaskCount"],
		["resources", "transferBytes"],
		["hero", "canvasCount"],
		["hero", "modelTransferBytes"],
		["hero", "modelRequestDurationMs"],
	];
	const medians = {};
	for (const [section, key] of paths) {
		medians[`${section}.${key}`] = median(
			samples.map((sample) => sample[section][key]),
		);
	}
	return medians;
}

async function main() {
	const server = spawn(
		process.execPath,
		[path.join(ROOT, "scripts/commands/serve-static-build.mjs")],
		{
			cwd: ROOT,
			env: { ...process.env, HOST, PORT: String(PORT) },
			stdio: "ignore",
		},
	);
	let browser;

	try {
		await waitForServer(server);
		browser = await chromium.launch({ headless: true });
		const results = [];

		for (const scenario of scenarios) {
			for (const route of scenario.routes) {
				const samples = [];
				for (let index = 0; index < SAMPLE_COUNT; index += 1) {
					samples.push(await collectSample(browser, scenario, route));
				}
				results.push({
					profile: scenario.name,
					viewport: scenario.viewport,
					route,
					sampleCount: samples.length,
					median: aggregateSamples(samples),
					samples,
				});
				const medianMetrics = aggregateSamples(samples);
				console.log(
					`${scenario.name.padEnd(7)} ${route.padEnd(48)} ` +
						`LCP ${medianMetrics["webVitals.lcpMs"]?.toFixed(0) ?? "n/a"} ms · ` +
						`CLS ${medianMetrics["webVitals.cls"]?.toFixed(3) ?? "n/a"}`,
				);
			}
		}

		const report = {
			generatedAt: new Date().toISOString(),
			origin: ORIGIN,
			browser: browser.version(),
			sampleCount: SAMPLE_COUNT,
			settleMsAfterLoad: SETTLE_MS,
			note: [
				"Local static-build profile. Transfer sizes are local HTTP observations,",
				"not CDN-compressed production transfer. LCP is observed after load and a",
				"fixed settle window; repeat on a production preview and physical devices",
				"before treating it as a release baseline.",
			].join(" "),
			results,
		};
		mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
		writeFileSync(OUTPUT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
		console.log(
			`\nPerformance profile written to ${path.relative(ROOT, OUTPUT_PATH)}`,
		);
	} finally {
		if (browser) await browser.close();
		if (server.exitCode === null && server.signalCode === null) {
			server.kill("SIGTERM");
			if (!(await waitForChildExit(server, 2_000))) {
				server.kill("SIGKILL");
				if (!(await waitForChildExit(server, 2_000))) {
					console.error("Static preview server did not exit after SIGKILL.");
				}
			}
		}
	}
}

main().catch((error) => {
	console.error(error instanceof Error ? error.stack : error);
	process.exitCode = 1;
});
