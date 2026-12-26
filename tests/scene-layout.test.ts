import { describe, expect, it } from "vitest";

import {
	getHeroSceneCanvasFrame,
	getOperatorModelTransform,
	getTechOrbitLayout,
	resolveHeroScenePresentationState,
	TECH_ORBIT_ANGULAR_SPEED,
	TECH_ORBIT_BOB_AMPLITUDE,
	TECH_ORBIT_BOB_FREQUENCY,
	TECH_ORBIT_CENTER_Y,
	TECH_ORBIT_DESKTOP_RADIUS_X,
	TECH_ORBIT_DESKTOP_RADIUS_Y,
	TECH_ORBIT_INITIAL_ROTATION,
	TECH_ORBIT_TILT,
} from "../app/components/three/scene-layout";

describe("Nexus Operator scene layout", () => {
	it("frames the desktop model with a stable top and a lower-body crop", () => {
		const frame = getOperatorModelTransform(-1, 1, false);

		expect(frame.scale).toBeCloseTo(2.65);
		expect(frame.topY).toBeCloseTo(0.94);
		expect(frame.bottomY).toBeCloseTo(-4.36);
		expect(frame.positionY - frame.scale).toBeCloseTo(frame.bottomY);
		expect(frame.positionY + frame.scale).toBeCloseTo(frame.topY);
	});

	it("anchors asymmetric bounds without assuming an origin at zero", () => {
		const frame = getOperatorModelTransform(-2.4, 1.6, false);

		expect(frame.positionY + -2.4 * frame.scale).toBeCloseTo(frame.bottomY);
		expect(frame.positionY + 1.6 * frame.scale).toBeCloseTo(frame.topY);
	});

	it("keeps compact framing close to the desktop bust composition", () => {
		const standard = getOperatorModelTransform(-1, 1, false);
		const compact = getOperatorModelTransform(-1, 1, true);

		expect(compact.topY).toBeCloseTo(standard.topY - 0.02);
		expect(compact.targetHeight).toBeCloseTo(standard.targetHeight - 0.25);
	});

	it("uses a narrower satellite orbit on portrait viewports", () => {
		const desktop = getTechOrbitLayout(false, false);
		const compact = getTechOrbitLayout(true, false);
		const portrait = getTechOrbitLayout(true, true);

		expect(compact.radiusX).toBeLessThan(desktop.radiusX);
		expect(portrait.radiusX).toBeLessThan(compact.radiusX);
		expect(portrait.radiusY).toBeLessThan(desktop.radiusY);
		expect(portrait.depth).toBe(compact.depth);
		expect(desktop.centerY).toBeCloseTo(TECH_ORBIT_CENTER_Y);
		expect(desktop.radiusX).toBeCloseTo(TECH_ORBIT_DESKTOP_RADIUS_X);
		expect(desktop.radiusY).toBeCloseTo(TECH_ORBIT_DESKTOP_RADIUS_Y);
	});

	it("shares one phase and speed for the artifact and core orbits", () => {
		expect(TECH_ORBIT_INITIAL_ROTATION).toBeCloseTo(-0.32);
		expect(TECH_ORBIT_ANGULAR_SPEED).toBeCloseTo(0.034);
		expect(TECH_ORBIT_TILT).toEqual([0.12, 0.045]);
		expect(TECH_ORBIT_CENTER_Y).toBeCloseTo(-0.08);
		expect(TECH_ORBIT_BOB_AMPLITUDE).toBeCloseTo(0.012);
		expect(TECH_ORBIT_BOB_FREQUENCY).toBeCloseTo(0.28);
		expect(TECH_ORBIT_DESKTOP_RADIUS_X).toBeCloseTo(1.94);
		expect(TECH_ORBIT_DESKTOP_RADIUS_Y).toBeCloseTo(1.27);
		expect((Math.PI * 2) / TECH_ORBIT_ANGULAR_SPEED).toBeCloseTo(184.8, 1);
	});

	it("expands the WebGL frame horizontally without changing its center or height", () => {
		const anchor = { left: 420, top: 120, width: 600, height: 520 };
		const frame = getHeroSceneCanvasFrame(anchor, false);

		expect(frame.width).toBeGreaterThan(anchor.width);
		expect(frame.height).toBe(anchor.height);
		expect(frame.left + frame.width / 2).toBeCloseTo(
			anchor.left + anchor.width / 2,
		);
		expect(frame.horizontalOverscan).toBeLessThanOrEqual(88);
	});

	it("uses capped horizontal overscan for compact viewports", () => {
		const anchor = { left: 16, top: 80, width: 358, height: 320 };
		const frame = getHeroSceneCanvasFrame(anchor, true);

		expect(frame.horizontalOverscan).toBeLessThanOrEqual(28);
		expect(frame.width).toBeGreaterThan(anchor.width);
		expect(frame.height).toBe(anchor.height);
		expect(frame.left + frame.width / 2).toBeCloseTo(
			anchor.left + anchor.width / 2,
		);
	});

	it("anchors the persistent Canvas in document coordinates", () => {
		const anchor = { left: 420, top: 120, width: 600, height: 520 };
		const frame = getHeroSceneCanvasFrame(anchor, false, 18, 640);

		expect(frame.left + frame.horizontalOverscan).toBe(438);
		expect(frame.top).toBe(760);
		expect(frame.height).toBe(anchor.height);
		expect(frame.left + frame.width / 2).toBeCloseTo(
			anchor.left + 18 + anchor.width / 2,
		);
	});

	it("keeps the static fallback until a ready renderer can be presented", () => {
		const shared = {
			active: true,
			anchorVisible: false,
			placementReady: true,
			rendererReady: true,
			shouldLoadScene: true,
			failed: false,
			webglUnavailable: false,
		};

		expect(resolveHeroScenePresentationState(shared)).toBe("loading");
		expect(
			resolveHeroScenePresentationState({
				...shared,
				anchorVisible: true,
				placementReady: false,
			}),
		).toBe("loading");
		expect(
			resolveHeroScenePresentationState({
				...shared,
				anchorVisible: true,
				placementReady: true,
			}),
		).toBe("ready");
		expect(
			resolveHeroScenePresentationState({
				...shared,
				active: false,
				anchorVisible: true,
				placementReady: true,
			}),
		).toBe("static");
		expect(
			resolveHeroScenePresentationState({
				...shared,
				failed: true,
			}),
		).toBe("fallback");
	});

	it("rejects invalid bounds instead of returning an invalid transform", () => {
		expect(() => getOperatorModelTransform(1, 1, false)).toThrow(
			"valid vertical bounds",
		);
		expect(() => getOperatorModelTransform(Number.NaN, 1, false)).toThrow(
			"valid vertical bounds",
		);
	});
});
