export type HeroSceneQuality = "constrained" | "standard";
export type HeroSceneMode = "fallback" | "static" | "3d";

export interface HeroScenePolicyInput {
	webglAvailable: boolean;
	reducedMotion: boolean;
	saveData: boolean;
	effectiveType?: string;
	deviceMemory?: number;
	hardwareConcurrency?: number;
	viewportWidth: number;
}

export interface HeroScenePolicy {
	mode: HeroSceneMode;
	quality: HeroSceneQuality;
	compactViewport: boolean;
	reason:
		| "webgl-unavailable"
		| "reduced-motion"
		| "save-data"
		| "slow-network"
		| "limited-memory"
		| "limited-cpu"
		| "adaptive-3d";
}

/**
 * Keep the static illustration for visitors who explicitly request less motion
 * or whose device/network signals suggest that WebGL would be a poor trade-off.
 * A compact viewport alone is not a reason to disable the scene.
 */
export function resolveHeroScenePolicy(
	input: HeroScenePolicyInput,
): HeroScenePolicy {
	const compactViewport = input.viewportWidth <= 1024;

	if (input.reducedMotion) {
		return {
			mode: "static",
			quality: "constrained",
			compactViewport,
			reason: "reduced-motion",
		};
	}
	if (input.saveData) {
		return {
			mode: "static",
			quality: "constrained",
			compactViewport,
			reason: "save-data",
		};
	}
	if (input.effectiveType === "slow-2g" || input.effectiveType === "2g") {
		return {
			mode: "static",
			quality: "constrained",
			compactViewport,
			reason: "slow-network",
		};
	}
	if (typeof input.deviceMemory === "number" && input.deviceMemory <= 2) {
		return {
			mode: "static",
			quality: "constrained",
			compactViewport,
			reason: "limited-memory",
		};
	}
	if (
		typeof input.hardwareConcurrency === "number" &&
		input.hardwareConcurrency <= 2
	) {
		return {
			mode: "static",
			quality: "constrained",
			compactViewport,
			reason: "limited-cpu",
		};
	}
	if (!input.webglAvailable) {
		return {
			mode: "fallback",
			quality: "constrained",
			compactViewport,
			reason: "webgl-unavailable",
		};
	}

	const constrainedMemory =
		typeof input.deviceMemory === "number" && input.deviceMemory <= 4;
	const constrainedCpu =
		typeof input.hardwareConcurrency === "number" &&
		input.hardwareConcurrency <= 4;
	const constrainedNetwork = input.effectiveType === "3g";
	const quality: HeroSceneQuality =
		compactViewport || constrainedMemory || constrainedCpu || constrainedNetwork
			? "constrained"
			: "standard";

	return {
		mode: "3d",
		quality,
		compactViewport,
		reason: "adaptive-3d",
	};
}
