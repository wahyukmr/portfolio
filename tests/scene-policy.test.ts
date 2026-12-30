import { describe, expect, it } from "vitest";

import { resolveHeroScenePolicy } from "../app/features/home/hero-scene/scene-policy";

const capableDesktop = {
	webglAvailable: true,
	reducedMotion: false,
	saveData: false,
	deviceMemory: 8,
	hardwareConcurrency: 8,
	viewportWidth: 1440,
};

describe("adaptive hero scene policy", () => {
	it("allows the full scene on capable desktop hardware", () => {
		expect(resolveHeroScenePolicy(capableDesktop)).toMatchObject({
			mode: "3d",
			quality: "standard",
			compactViewport: false,
		});
	});

	it("keeps the 3D scene enabled on a capable tablet with constrained quality", () => {
		expect(
			resolveHeroScenePolicy({ ...capableDesktop, viewportWidth: 834 }),
		).toMatchObject({
			mode: "3d",
			quality: "constrained",
			compactViewport: true,
		});
	});

	it("allows a capable phone and does not require a fine pointer", () => {
		expect(
			resolveHeroScenePolicy({ ...capableDesktop, viewportWidth: 390 }),
		).toMatchObject({ mode: "3d", quality: "constrained" });
	});

	it.each([
		["reduced motion", { reducedMotion: true }, "reduced-motion"],
		["Save-Data", { saveData: true }, "save-data"],
		["2 GB memory", { deviceMemory: 2 }, "limited-memory"],
		["two CPU cores", { hardwareConcurrency: 2 }, "limited-cpu"],
		["2G network", { effectiveType: "2g" }, "slow-network"],
	] as const)("uses the static fallback for %s", (_name, overrides, reason) => {
		expect(
			resolveHeroScenePolicy({ ...capableDesktop, ...overrides }),
		).toMatchObject({ mode: "static", reason });
	});

	it("reports a WebGL fallback when capable visitors have no WebGL context", () => {
		expect(
			resolveHeroScenePolicy({ ...capableDesktop, webglAvailable: false }),
		).toMatchObject({ mode: "fallback", reason: "webgl-unavailable" });
	});
});
