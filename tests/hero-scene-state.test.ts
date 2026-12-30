import { describe, expect, it } from "vitest";

import {
	heroSceneRuntimeReducer,
	INITIAL_HERO_SCENE_RUNTIME_STATE,
} from "../app/features/home/hero-scene/scene-state";

describe("Hero scene runtime state transitions", () => {
	it("moves from idle to requested to ready", () => {
		const requested = heroSceneRuntimeReducer(
			INITIAL_HERO_SCENE_RUNTIME_STATE,
			{ type: "request" },
		);
		expect(requested).toEqual({
			requested: true,
			rendererReady: false,
			failed: false,
		});
		expect(heroSceneRuntimeReducer(requested, { type: "ready" })).toEqual({
			requested: true,
			rendererReady: true,
			failed: false,
		});
	});

	it("keeps a failed renderer in fallback despite later observer events", () => {
		const failed = heroSceneRuntimeReducer(INITIAL_HERO_SCENE_RUNTIME_STATE, {
			type: "failed",
		});
		expect(heroSceneRuntimeReducer(failed, { type: "request" })).toBe(failed);
		expect(heroSceneRuntimeReducer(failed, { type: "ready" })).toBe(failed);
	});

	it("disables an ineligible scene and preserves an existing failure", () => {
		const ready = heroSceneRuntimeReducer(
			heroSceneRuntimeReducer(INITIAL_HERO_SCENE_RUNTIME_STATE, {
				type: "request",
			}),
			{ type: "ready" },
		);
		expect(heroSceneRuntimeReducer(ready, { type: "disable" })).toEqual({
			requested: false,
			rendererReady: false,
			failed: false,
		});

		const failed = heroSceneRuntimeReducer(ready, { type: "failed" });
		expect(heroSceneRuntimeReducer(failed, { type: "disable" })).toEqual({
			requested: false,
			rendererReady: false,
			failed: true,
		});
	});
});
