export interface HeroSceneRuntimeState {
	requested: boolean;
	rendererReady: boolean;
	failed: boolean;
}

export type HeroSceneRuntimeAction =
	| { type: "request" }
	| { type: "ready" }
	| { type: "failed" }
	| { type: "disable" };

export const INITIAL_HERO_SCENE_RUNTIME_STATE: HeroSceneRuntimeState = {
	requested: false,
	rendererReady: false,
	failed: false,
};

/**
 * Runtime lifecycle transitions are deliberately monotonic after failure:
 * a failed WebGL scene falls back for the current page lifetime and is not
 * silently retried by observer churn or route transitions.
 */
export function heroSceneRuntimeReducer(
	state: HeroSceneRuntimeState,
	action: HeroSceneRuntimeAction,
): HeroSceneRuntimeState {
	switch (action.type) {
		case "request":
			return state.failed ? state : { ...state, requested: true };
		case "ready":
			return state.failed
				? state
				: { requested: true, rendererReady: true, failed: false };
		case "failed":
			return { requested: false, rendererReady: false, failed: true };
		case "disable":
			return {
				...state,
				requested: false,
				rendererReady: false,
			};
	}
}
