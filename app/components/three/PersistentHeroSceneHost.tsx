import {
	Component,
	lazy,
	type ReactNode,
	Suspense,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";

import { type HeroSceneQuality, useHeroSceneStatus } from "./HeroSceneStatus";
import { getHeroSceneCanvasFrame } from "./scene-layout";
import { resolveHeroScenePolicy } from "./scene-policy";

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
		console.error("Hero scene failed; keeping the static SVG fallback.", error);
		this.props.onFailure();
	}

	render() {
		return this.state.hasError ? null : this.props.children;
	}
}

type NetworkInformationLike = {
	addEventListener?: (
		type: "change",
		listener: EventListenerOrEventListenerObject,
	) => void;
	removeEventListener?: (
		type: "change",
		listener: EventListenerOrEventListenerObject,
	) => void;
	saveData?: boolean;
	effectiveType?: string;
};

type NavigatorWithCapabilities = Navigator & {
	deviceMemory?: number;
	connection?: NetworkInformationLike;
};

let cachedWebGLAvailability: boolean | undefined;

/** Probe once and immediately release the temporary context. */
function isWebGLAvailable(): boolean {
	if (cachedWebGLAvailability !== undefined) return cachedWebGLAvailability;

	try {
		const canvas = document.createElement("canvas");
		const context = canvas.getContext("webgl2") || canvas.getContext("webgl");
		if (!context) {
			cachedWebGLAvailability = false;
			return false;
		}

		context.getExtension("WEBGL_lose_context")?.loseContext();
		cachedWebGLAvailability = true;
		return true;
	} catch {
		cachedWebGLAvailability = false;
		return false;
	}
}

function isAnchorActuallyVisible(element: HTMLElement) {
	const rect = element.getBoundingClientRect();
	return (
		rect.width > 0 &&
		rect.height > 0 &&
		rect.bottom > 0 &&
		rect.top < window.innerHeight &&
		rect.right > 0 &&
		rect.left < window.innerWidth
	);
}

/**
 * Persistent route-level host. The renderer stays mounted after the visitor
 * leaves Home, but its ambient scheduler pauses until the Home anchor returns.
 */
export function PersistentHeroSceneHost({ active }: { active: boolean }) {
	const { setStatus } = useHeroSceneStatus();
	const hostRef = useRef<HTMLDivElement>(null);
	const [anchorVisible, setAnchorVisible] = useState(false);
	const [shouldLoadScene, setShouldLoadScene] = useState(false);
	const [isInView, setIsInView] = useState(false);
	const [sceneReady, setSceneReady] = useState(false);
	const [sceneFailed, setSceneFailed] = useState(false);
	const [webglUnavailable, setWebglUnavailable] = useState(false);
	const [compactViewport, setCompactViewport] = useState(false);
	const [portrait, setPortrait] = useState(false);
	const [isFinePointer, setIsFinePointer] = useState(false);
	const [sceneQuality, setSceneQuality] =
		useState<HeroSceneQuality>("constrained");

	// Readiness describes the persistent renderer, not whether Home is the
	// current route. Keeping this sticky prevents the SVG from flashing again
	// when a healthy Canvas is revealed after route navigation.
	const sceneState =
		sceneFailed || webglUnavailable
			? "fallback"
			: sceneReady
				? "ready"
				: shouldLoadScene && active
					? "loading"
					: "static";

	useEffect(() => {
		setStatus({ state: sceneState, quality: sceneQuality });
	}, [sceneQuality, sceneState, setStatus]);

	const handleSceneReady = useCallback(() => {
		setSceneReady(true);
		setSceneFailed(false);
	}, []);

	const handleSceneFailure = useCallback(() => {
		setSceneReady(false);
		setSceneFailed(true);
		setShouldLoadScene(false);
		setIsInView(false);
	}, []);

	useEffect(() => {
		if (!active || sceneFailed) return;
		if (typeof window.matchMedia !== "function") return;

		const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
		const compactMedia = window.matchMedia("(max-width: 63.999rem)");
		const portraitMedia = window.matchMedia("(orientation: portrait)");
		const pointerMedia = window.matchMedia("(pointer: fine)");
		const browser = navigator as NavigatorWithCapabilities;
		const connection = browser.connection;

		let anchor: HTMLElement | null = null;
		let eligible = false;
		let intersectionObserver: IntersectionObserver | undefined;
		let resizeObserver: ResizeObserver | undefined;
		let frame = 0;

		const clearObservers = () => {
			intersectionObserver?.disconnect();
			resizeObserver?.disconnect();
			intersectionObserver = undefined;
			resizeObserver = undefined;
			anchor = null;
		};

		const updatePlacement = () => {
			const host = hostRef.current;
			if (!anchor || !eligible) {
				setAnchorVisible(false);
				setIsInView(false);
				return;
			}

			const rect = anchor.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) {
				setAnchorVisible(false);
				setIsInView(false);
				return;
			}

			if (host) {
				const canvasFrame = getHeroSceneCanvasFrame(rect, compactMedia.matches);
				host.style.left = `${canvasFrame.left}px`;
				host.style.top = `${canvasFrame.top}px`;
				host.style.width = `${canvasFrame.width}px`;
				host.style.height = `${canvasFrame.height}px`;
				host.dataset.horizontalOverscan = String(
					canvasFrame.horizontalOverscan,
				);
			}

			const visible = isAnchorActuallyVisible(anchor);
			setAnchorVisible(visible);
			setIsInView(visible);
		};

		const schedulePlacementUpdate = () => {
			if (frame) return;
			frame = window.requestAnimationFrame(() => {
				frame = 0;
				updatePlacement();
			});
		};

		const attachAnchor = () => {
			if (!eligible) return;
			const nextAnchor = document.querySelector<HTMLElement>(
				"[data-hero-scene-anchor='true']",
			);
			if (nextAnchor === anchor) {
				schedulePlacementUpdate();
				return;
			}

			clearObservers();
			anchor = nextAnchor;
			if (!anchor) {
				setAnchorVisible(false);
				setIsInView(false);
				return;
			}

			try {
				if (typeof window.IntersectionObserver !== "function") {
					setAnchorVisible(false);
					setIsInView(false);
					return;
				}

				intersectionObserver = new window.IntersectionObserver(
					(entries) => {
						const intersecting = entries.some((entry) => entry.isIntersecting);
						if (intersecting && !sceneFailed) setShouldLoadScene(true);
						setIsInView(intersecting && active);
						schedulePlacementUpdate();
					},
					{ rootMargin: "180px 0px", threshold: 0.01 },
				);
				intersectionObserver.observe(anchor);
				if (typeof window.ResizeObserver === "function") {
					resizeObserver = new window.ResizeObserver(schedulePlacementUpdate);
					resizeObserver.observe(anchor);
				}
				schedulePlacementUpdate();
			} catch {
				clearObservers();
				setAnchorVisible(false);
				setIsInView(false);
			}
		};

		const updateEligibility = () => {
			const capabilitySignals = {
				reducedMotion: motionMedia.matches,
				saveData: connection?.saveData === true,
				effectiveType: connection?.effectiveType,
				deviceMemory: browser.deviceMemory,
				hardwareConcurrency: browser.hardwareConcurrency,
				viewportWidth: window.innerWidth,
			};
			// Do not allocate a temporary WebGL context when an explicit user or
			// device constraint has already selected the static illustration.
			const preliminaryPolicy = resolveHeroScenePolicy({
				...capabilitySignals,
				webglAvailable: true,
			});
			const policy =
				preliminaryPolicy.mode === "static"
					? preliminaryPolicy
					: resolveHeroScenePolicy({
							...capabilitySignals,
							webglAvailable: isWebGLAvailable(),
						});

			setCompactViewport(policy.compactViewport);
			setPortrait(portraitMedia.matches);
			setIsFinePointer(pointerMedia.matches);
			setSceneQuality(policy.quality);

			if (policy.mode !== "3d") {
				eligible = false;
				setWebglUnavailable(policy.mode === "fallback");
				setShouldLoadScene(false);
				setIsInView(false);
				setSceneReady(false);
				setAnchorVisible(false);
				clearObservers();
				setStatus({ state: policy.mode, quality: policy.quality });
				return;
			}

			setWebglUnavailable(false);
			eligible = true;
			attachAnchor();
		};

		const bindMedia = (
			media: MediaQueryList,
			handler: () => void,
		): (() => void) => {
			if (typeof media.addEventListener === "function") {
				media.addEventListener("change", handler);
				return () => media.removeEventListener("change", handler);
			}
			media.addListener(handler);
			return () => media.removeListener(handler);
		};

		const mutationRoot =
			document.getElementById("main-content") ?? document.body;
		const mutationObserver =
			typeof window.MutationObserver === "function"
				? new window.MutationObserver(attachAnchor)
				: undefined;
		mutationObserver?.observe(mutationRoot, {
			childList: true,
			subtree: true,
		});
		window.addEventListener("scroll", schedulePlacementUpdate, {
			passive: true,
		});
		window.addEventListener("resize", updateEligibility);

		const unbindMotion = bindMedia(motionMedia, updateEligibility);
		const unbindCompact = bindMedia(compactMedia, updateEligibility);
		const unbindPortrait = bindMedia(portraitMedia, updateEligibility);
		const unbindPointer = bindMedia(pointerMedia, updateEligibility);
		connection?.addEventListener?.("change", updateEligibility);

		updateEligibility();

		return () => {
			unbindMotion();
			unbindCompact();
			unbindPortrait();
			unbindPointer();
			connection?.removeEventListener?.("change", updateEligibility);
			window.removeEventListener("scroll", schedulePlacementUpdate);
			window.removeEventListener("resize", updateEligibility);
			mutationObserver?.disconnect();
			clearObservers();
			if (frame) window.cancelAnimationFrame(frame);
		};
	}, [active, sceneFailed, setStatus]);

	const visible = active && anchorVisible && !sceneFailed && !webglUnavailable;

	return (
		<div
			ref={hostRef}
			aria-hidden="true"
			className="hero-scene-host"
			data-scene-quality={sceneQuality}
			data-scene-state={sceneState}
			data-visible={visible}
		>
			{shouldLoadScene && !sceneFailed && !webglUnavailable ? (
				<div className="hero-scene-host__canvas" data-ready={sceneReady}>
					<SceneErrorBoundary onFailure={handleSceneFailure}>
						<Suspense fallback={null}>
							{/* Root-margin observation preloads the scene; animation starts only
							    once the anchor is actually visible. */}
							<HeroSceneCanvas
								active={active && isInView && anchorVisible}
								quality={sceneQuality}
								isCompactViewport={compactViewport}
								isPortrait={portrait}
								interactive={isFinePointer}
								onReady={handleSceneReady}
								onUnavailable={handleSceneFailure}
							/>
						</Suspense>
					</SceneErrorBoundary>
				</div>
			) : null}
		</div>
	);
}
