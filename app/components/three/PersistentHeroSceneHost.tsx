import {
	Component,
	lazy,
	type ReactNode,
	Suspense,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

import { type HeroSceneQuality, useHeroSceneStatus } from "./HeroSceneStatus";
import {
	getHeroSceneCanvasFrame,
	resolveHeroScenePresentationState,
} from "./scene-layout";
import { resolveHeroScenePolicy } from "./scene-policy";

// Avoid server-side layout-effect warnings while still synchronizing host
// position and shared presentation state before paint in the browser.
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
 * Persistent route-level host. Its document-space position is measured when
 * layout changes, then the browser scrolls it naturally with the Home anchor.
 * Only visibility is synchronized during scrolling; no fixed-position writes
 * or React state updates are performed for every scroll frame.
 */
export function PersistentHeroSceneHost({ active }: { active: boolean }) {
	const { setStatus } = useHeroSceneStatus();
	const hostRef = useRef<HTMLDivElement>(null);
	const [anchorVisible, setAnchorVisible] = useState(false);
	const [placementReady, setPlacementReady] = useState(false);
	const [shouldLoadScene, setShouldLoadScene] = useState(false);
	const [isInView, setIsInView] = useState(false);
	const [sceneReady, setSceneReady] = useState(false);
	const [sceneFailed, setSceneFailed] = useState(false);
	const [compactViewport, setCompactViewport] = useState(false);
	const [portrait, setPortrait] = useState(false);
	const [isFinePointer, setIsFinePointer] = useState(false);
	const [sceneQuality, setSceneQuality] =
		useState<HeroSceneQuality>("constrained");

	const sceneState = resolveHeroScenePresentationState({
		active,
		anchorVisible,
		placementReady,
		rendererReady: sceneReady,
		shouldLoadScene,
		failed: sceneFailed,
		webglUnavailable: false,
	});

	// Re-anchor synchronously when Home returns so a previously-ready Canvas
	// is visible in its correct position before the browser paints. This avoids
	// flashing the SVG fallback while passive observers are being reattached.
	useIsomorphicLayoutEffect(() => {
		if (!active || sceneFailed) return;

		const anchor = document.querySelector<HTMLElement>(
			"[data-hero-scene-anchor='true']",
		);
		const host = hostRef.current;
		if (!anchor || !host) {
			setAnchorVisible(false);
			setIsInView(false);
			setPlacementReady(false);
			return;
		}

		const rect = anchor.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) {
			setAnchorVisible(false);
			setIsInView(false);
			setPlacementReady(false);
			return;
		}

		const compactViewport = window.matchMedia("(max-width: 63.999rem)").matches;
		const frame = getHeroSceneCanvasFrame(
			rect,
			compactViewport,
			window.scrollX,
			window.scrollY,
			document.documentElement.clientWidth || window.innerWidth,
		);
		host.style.left = `${frame.left}px`;
		host.style.top = `${frame.top}px`;
		host.style.width = `${frame.width}px`;
		host.style.height = `${frame.height}px`;
		host.dataset.horizontalOverscan = String(frame.horizontalOverscan);

		const visible = isAnchorActuallyVisible(anchor);
		setAnchorVisible(visible);
		setIsInView(visible);
		setPlacementReady(true);
	}, [active, sceneFailed]);

	useIsomorphicLayoutEffect(() => {
		// Do not mutate the outgoing Home snapshot when a late WebGL callback
		// completes during a route transition. The last presented state remains
		// stable until Home becomes active again.
		if (!active) return;
		setStatus({ state: sceneState, quality: sceneQuality });
	}, [active, sceneQuality, sceneState, setStatus]);

	const handleSceneReady = useCallback(() => {
		setSceneReady(true);
		setSceneFailed(false);
	}, []);

	const handleSceneFailure = useCallback(() => {
		setSceneReady(false);
		setSceneFailed(true);
		setShouldLoadScene(false);
		setIsInView(false);
		setAnchorVisible(false);
		setPlacementReady(false);
	}, []);

	// A visible hero must not remain in `loading` forever if the browser creates
	// a context but never produces a first frame (for example, a stalled or
	// software-only WebGL renderer). The procedural SVG remains available.
	useEffect(() => {
		if (
			!active ||
			!anchorVisible ||
			!placementReady ||
			!shouldLoadScene ||
			sceneReady ||
			sceneFailed
		) {
			return;
		}

		const timeout = window.setTimeout(() => {
			console.warn(
				"Hero scene did not become render-ready in time; using the static fallback.",
			);
			handleSceneFailure();
		}, 8_000);

		return () => window.clearTimeout(timeout);
	}, [
		active,
		anchorVisible,
		placementReady,
		shouldLoadScene,
		sceneReady,
		sceneFailed,
		handleSceneFailure,
	]);

	useEffect(() => {
		// Route inactivity already hides the host through `visible`. Preserve the
		// last measured placement and renderer-ready state so the persistent
		// Canvas can be captured as the incoming Home view-transition snapshot.
		// The layout effect above re-anchors it synchronously before the next paint.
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
		let visibilityFrame = 0;

		const clearObservers = () => {
			intersectionObserver?.disconnect();
			resizeObserver?.disconnect();
			intersectionObserver = undefined;
			resizeObserver = undefined;
			anchor = null;
		};

		const updatePlacement = () => {
			const host = hostRef.current;
			if (!anchor || !eligible || !host) {
				setPlacementReady(false);
				return;
			}

			const rect = anchor.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) {
				setPlacementReady(false);
				return;
			}

			const canvasFrame = getHeroSceneCanvasFrame(
				rect,
				compactMedia.matches,
				window.scrollX,
				window.scrollY,
				document.documentElement.clientWidth || window.innerWidth,
			);
			host.style.left = `${canvasFrame.left}px`;
			host.style.top = `${canvasFrame.top}px`;
			host.style.width = `${canvasFrame.width}px`;
			host.style.height = `${canvasFrame.height}px`;
			host.dataset.horizontalOverscan = String(canvasFrame.horizontalOverscan);
			setPlacementReady(true);
		};

		const updateVisibility = () => {
			const visible = Boolean(
				anchor && eligible && isAnchorActuallyVisible(anchor),
			);
			setAnchorVisible((current) => (current === visible ? current : visible));
			setIsInView((current) => (current === visible ? current : visible));
		};

		const schedulePlacementUpdate = () => {
			if (frame) return;
			frame = window.requestAnimationFrame(() => {
				frame = 0;
				updatePlacement();
			});
		};

		const scheduleVisibilityUpdate = () => {
			if (visibilityFrame) return;
			visibilityFrame = window.requestAnimationFrame(() => {
				visibilityFrame = 0;
				updateVisibility();
			});
		};

		const attachAnchor = () => {
			if (!eligible) return;
			const nextAnchor = document.querySelector<HTMLElement>(
				"[data-hero-scene-anchor='true']",
			);
			if (nextAnchor === anchor) {
				schedulePlacementUpdate();
				scheduleVisibilityUpdate();
				return;
			}

			clearObservers();
			anchor = nextAnchor;

			if (!anchor) {
				setPlacementReady(false);
				setAnchorVisible(false);
				setIsInView(false);
				return;
			}

			try {
				if (typeof window.IntersectionObserver !== "function") return;

				intersectionObserver = new window.IntersectionObserver(
					(entries) => {
						if (entries.some((entry) => entry.isIntersecting) && !sceneFailed) {
							setShouldLoadScene(true);
						}
						scheduleVisibilityUpdate();
					},
					{ rootMargin: "180px 0px", threshold: 0.01 },
				);
				intersectionObserver.observe(anchor);

				if (typeof window.ResizeObserver === "function") {
					resizeObserver = new window.ResizeObserver(schedulePlacementUpdate);
					resizeObserver.observe(anchor);
					const mainContent = document.getElementById("main-content");
					if (mainContent) resizeObserver.observe(mainContent);
				}

				updatePlacement();
				updateVisibility();
			} catch {
				clearObservers();
				setAnchorVisible(false);
				setIsInView(false);
				setPlacementReady(false);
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
			// Avoid creating a sacrificial WebGL context just to probe support.
			// The real Canvas and its surrounding error boundary are authoritative.
			const policy = resolveHeroScenePolicy({
				...capabilitySignals,
				webglAvailable: true,
			});

			setCompactViewport(policy.compactViewport);
			setPortrait(portraitMedia.matches);
			setIsFinePointer(pointerMedia.matches);
			setSceneQuality(policy.quality);

			if (policy.mode !== "3d") {
				eligible = false;
				setShouldLoadScene(false);
				setIsInView(false);
				setSceneReady(false);
				setAnchorVisible(false);
				setPlacementReady(false);
				clearObservers();
				setStatus({ state: policy.mode, quality: policy.quality });
				return;
			}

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

		// The absolute document-space Canvas follows normal browser scrolling.
		// Scroll work is now a read-only visibility check, not repeated geometry
		// writes that can lag behind momentum scrolling.
		window.addEventListener("scroll", scheduleVisibilityUpdate, {
			passive: true,
		});
		window.addEventListener("resize", updateEligibility);

		const unbindMotion = bindMedia(motionMedia, updateEligibility);
		const unbindCompact = bindMedia(compactMedia, updateEligibility);
		const unbindPortrait = bindMedia(portraitMedia, updateEligibility);
		const unbindPointer = bindMedia(pointerMedia, updateEligibility);
		connection?.addEventListener?.("change", updateEligibility);

		updateEligibility();
		void document.fonts?.ready.then(schedulePlacementUpdate);

		return () => {
			unbindMotion();
			unbindCompact();
			unbindPortrait();
			unbindPointer();
			connection?.removeEventListener?.("change", updateEligibility);
			window.removeEventListener("scroll", scheduleVisibilityUpdate);
			window.removeEventListener("resize", updateEligibility);
			mutationObserver?.disconnect();
			clearObservers();
			if (frame) window.cancelAnimationFrame(frame);
			if (visibilityFrame) window.cancelAnimationFrame(visibilityFrame);
		};
	}, [active, sceneFailed, setStatus]);

	const visible = active && anchorVisible && placementReady && !sceneFailed;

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
			{shouldLoadScene && !sceneFailed ? (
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
