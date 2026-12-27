import { useHeroSceneStatus } from "./HeroSceneStatus";
import { HeroVisualFallback } from "./HeroVisualFallback";

/**
 * Stable layout anchor and always-available visual fallback.
 * The persistent WebGL canvas is owned by LangLayout, not this route component,
 * so leaving Home does not destroy a successfully-created renderer/context.
 */
export function HeroVisual() {
	const { state, quality } = useHeroSceneStatus();

	return (
		<div
			aria-hidden="true"
			className="hero-visual"
			data-hero-scene-anchor="true"
			data-scene-quality={quality}
			data-scene-state={state}
		>
			<div
				className="hero-visual__fallback-layer"
				data-visible={state !== "ready"}
			>
				<HeroVisualFallback />
			</div>
		</div>
	);
}
