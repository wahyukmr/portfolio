import {
	Component,
	lazy,
	type ReactNode,
	Suspense,
	useCallback,
	useEffect,
	useLayoutEffect,
	useReducer,
} from "react";

import { reportRuntimeDiagnostic } from "~/lib/diagnostics/runtime-diagnostics";

import { useHeroSceneStatus } from "./HeroSceneStatus";
import { useHeroSceneAnchor } from "./hooks/useHeroSceneAnchor";
import { useHeroSceneEligibility } from "./hooks/useHeroSceneEligibility";
import { resolveHeroScenePresentationState } from "./scene-layout";
import {
	heroSceneRuntimeReducer,
	INITIAL_HERO_SCENE_RUNTIME_STATE,
} from "./scene-state";

const useIsomorphicLayoutEffect =
	typeof document === "undefined" ? useEffect : useLayoutEffect;

const HeroSceneCanvas = lazy(() =>
	import("./HeroSceneCanvas").then((module) => ({
		default: module.HeroSceneCanvas,
	})),
);

interface SceneErrorBoundaryProps {
	children: ReactNode;
	onFailure: () => void;
}

interface SceneErrorBoundaryState {
	hasError: boolean;
}

class SceneErrorBoundary extends Component<
	SceneErrorBoundaryProps,
	SceneErrorBoundaryState
> {
	state: SceneErrorBoundaryState = { hasError: false };

	static getDerivedStateFromError(): SceneErrorBoundaryState {
		return { hasError: true };
	}

	componentDidCatch(error: Error) {
		reportRuntimeDiagnostic({
			severity: "error",
			source: "hero.scene-error-boundary",
			error,
			message: "Hero scene failed; keeping the static SVG fallback.",
		});
		this.props.onFailure();
	}

	render() {
		return this.state.hasError ? null : this.props.children;
	}
}

/**
 * Route-persistent Home scene host. Browser eligibility, anchor/observer work,
 * and runtime state transitions are delegated to narrowly scoped modules.
 * This component remains the composition point for Canvas, fallback, timeout,
 * and the shared View Transition presentation contract.
 */
export function PersistentHeroSceneHost({ active }: { active: boolean }) {
	const { setStatus } = useHeroSceneStatus();
	const [runtime, dispatch] = useReducer(
		heroSceneRuntimeReducer,
		INITIAL_HERO_SCENE_RUNTIME_STATE,
	);
	const eligibility = useHeroSceneEligibility(active);
	const policy = eligibility?.policy;
	const sceneQuality = policy?.quality ?? "constrained";
	const compactViewport = policy?.compactViewport ?? false;
	const isPortrait = eligibility?.portrait ?? false;
	const interactive = eligibility?.finePointer ?? false;
	const onNearViewport = useCallback(() => dispatch({ type: "request" }), []);
	const { hostRef, anchorVisible, placementReady, isInView } =
		useHeroSceneAnchor({
			active,
			enabled: policy?.mode === "3d" && !runtime.failed,
			failed: runtime.failed,
			compactViewport,
			onNearViewport,
		});

	const sceneState = resolveHeroScenePresentationState({
		active,
		anchorVisible,
		placementReady,
		rendererReady: runtime.rendererReady,
		shouldLoadScene: runtime.requested,
		failed: runtime.failed,
		webglUnavailable: policy?.mode === "fallback",
	});

	useIsomorphicLayoutEffect(() => {
		if (!active) return;
		setStatus({ state: sceneState, quality: sceneQuality });
	}, [active, sceneQuality, sceneState, setStatus]);

	useEffect(() => {
		if (!active || !policy || policy.mode === "3d") return;

		if (policy.mode === "fallback") {
			reportRuntimeDiagnostic({
				severity: "warning",
				source: "hero.webgl-unavailable",
				message: "WebGL is unavailable; using the static SVG fallback.",
				context: { reason: policy.reason },
			});
		}

		dispatch({ type: "disable" });
	}, [active, policy]);

	const handleSceneReady = useCallback(() => {
		dispatch({ type: "ready" });
	}, []);

	const handleSceneFailure = useCallback(() => {
		dispatch({ type: "failed" });
	}, []);

	const handleSceneUnavailable = useCallback(
		(reason: "first-frame-context-lost" | "webgl-context-lost") => {
			reportRuntimeDiagnostic({
				severity: "warning",
				source: "hero.webgl-unavailable",
				message: "WebGL became unavailable; using the static SVG fallback.",
				context: { reason },
			});
			handleSceneFailure();
		},
		[handleSceneFailure],
	);

	// A visible hero must not remain in `loading` forever if a context is
	// created but never presents its first frame. The SVG remains available.
	useEffect(() => {
		if (
			!active ||
			!anchorVisible ||
			!placementReady ||
			!runtime.requested ||
			runtime.rendererReady ||
			runtime.failed
		) {
			return;
		}

		const timeout = window.setTimeout(() => {
			reportRuntimeDiagnostic({
				severity: "warning",
				source: "hero.scene-timeout",
				message:
					"Hero scene did not become render-ready in time; using the static fallback.",
				context: { timeoutMs: 8_000 },
			});
			handleSceneFailure();
		}, 8_000);

		return () => window.clearTimeout(timeout);
	}, [
		active,
		anchorVisible,
		placementReady,
		runtime.requested,
		runtime.rendererReady,
		runtime.failed,
		handleSceneFailure,
	]);

	const visible = active && anchorVisible && placementReady && !runtime.failed;
	const shouldRenderCanvas =
		policy?.mode === "3d" && runtime.requested && !runtime.failed;

	return (
		<div
			ref={hostRef}
			aria-hidden="true"
			className="hero-scene-host"
			data-scene-quality={sceneQuality}
			data-scene-state={sceneState}
			data-position-ready={placementReady}
			data-visible={visible}
		>
			{shouldRenderCanvas ? (
				<div
					className="hero-scene-host__canvas"
					data-ready={runtime.rendererReady}
				>
					<SceneErrorBoundary onFailure={handleSceneFailure}>
						<Suspense fallback={null}>
							{/* The observer preloads the scene; animation starts only when visible. */}
							<HeroSceneCanvas
								active={active && isInView && anchorVisible}
								quality={sceneQuality}
								isCompactViewport={compactViewport}
								isPortrait={isPortrait}
								interactive={interactive}
								onReady={handleSceneReady}
								onUnavailable={handleSceneUnavailable}
							/>
						</Suspense>
					</SceneErrorBoundary>
				</div>
			) : null}
		</div>
	);
}
