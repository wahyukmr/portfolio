import { describe, expect, it } from "vitest";

import { getHeroSceneCanvasFrame } from "../app/features/home/hero-scene/scene-layout";

describe("persistent hero canvas placement", () => {
	it("preserves model overscan when it fits inside the viewport", () => {
		const frame = getHeroSceneCanvasFrame(
			{ left: 420, top: 180, width: 500, height: 420 },
			false,
			0,
			0,
			1440,
		);

		expect(frame.left).toBeCloseTo(352.5);
		expect(frame.width).toBeCloseTo(635);
		expect(frame.horizontalOverscan).toBeCloseTo(67.5);
	});

	it("clips the detached canvas to the viewport when text scaling widens its anchor", () => {
		const frame = getHeroSceneCanvasFrame(
			{ left: -120, top: 180, width: 560, height: 420 },
			true,
			0,
			0,
			320,
		);

		expect(frame.left).toBe(0);
		expect(frame.width).toBe(320);
		expect(frame.left + frame.width).toBeLessThanOrEqual(320);
		expect(frame.horizontalOverscan).toBe(0);
	});

	it("keeps document-space placement aligned after horizontal scrolling", () => {
		const frame = getHeroSceneCanvasFrame(
			{ left: -8, top: 180, width: 220, height: 180 },
			true,
			40,
			300,
			320,
		);

		expect(frame.left).toBe(40);
		expect(frame.top).toBe(480);
		expect(frame.left + frame.width).toBeLessThanOrEqual(360);
	});
});
