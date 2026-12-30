import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

import { getHeroSceneCanvasFrame } from "../scene-layout";

const useIsomorphicLayoutEffect =
	typeof document === "undefined" ? useEffect : useLayoutEffect;

function isAnchorActuallyVisible(element: HTMLElement): boolean {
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

interface UseHeroSceneAnchorOptions {
	active: boolean;
	enabled: boolean;
	failed: boolean;
	compactViewport: boolean;
	onNearViewport: () => void;
}

/**
 * Owns DOM anchor discovery, observer subscriptions, persistent-host geometry,
 * and viewport visibility. It intentionally preserves its last state while
 * the route is inactive so React View Transitions can snapshot the same Canvas.
 */
export function useHeroSceneAnchor({
	active,
	enabled,
	failed,
	compactViewport,
	onNearViewport,
}: UseHeroSceneAnchorOptions) {
	const hostRef = useRef<HTMLDivElement>(null);
	const [anchorVisible, setAnchorVisible] = useState(false);
	const [placementReady, setPlacementReady] = useState(false);
	const [isInView, setIsInView] = useState(false);

	const updateHostPlacement = useCallback(
		(anchor: HTMLElement) => {
			const host = hostRef.current;
			if (!host) return false;

			const rect = anchor.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return false;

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
			return true;
		},
		[compactViewport],
	);

	// Re-anchor synchronously when Home returns. Do not reset placement while a
	// different route is active: doing so breaks the incoming hero snapshot.
	useIsomorphicLayoutEffect(() => {
		if (!active || failed) return;

		const anchor = document.querySelector<HTMLElement>(
			"[data-hero-scene-anchor='true']",
		);
		if (!anchor || !updateHostPlacement(anchor)) {
			setAnchorVisible(false);
			setIsInView(false);
			setPlacementReady(false);
			return;
		}

		const visible = isAnchorActuallyVisible(anchor);
		setAnchorVisible(visible);
		setIsInView(visible);
		setPlacementReady(true);
	}, [active, failed, updateHostPlacement]);

	useEffect(() => {
		if (!active) return;
		let disposed = false;
		if (!enabled || failed) {
			const resetFrame = window.requestAnimationFrame(() => {
				if (disposed) return;
				setAnchorVisible(false);
				setIsInView(false);
				setPlacementReady(false);
			});
			return () => {
				disposed = true;
				window.cancelAnimationFrame(resetFrame);
			};
		}

		let anchor: HTMLElement | null = null;
		let intersectionObserver: IntersectionObserver | undefined;
		let resizeObserver: ResizeObserver | undefined;
		let placementFrame = 0;
		let visibilityFrame = 0;

		const clearObservers = () => {
			intersectionObserver?.disconnect();
			resizeObserver?.disconnect();
			intersectionObserver = undefined;
			resizeObserver = undefined;
			anchor = null;
		};

		const updatePlacement = () => {
			if (disposed) return;
			if (!anchor || !updateHostPlacement(anchor)) {
				setPlacementReady(false);
				return;
			}
			setPlacementReady(true);
		};

		const updateVisibility = () => {
			if (disposed) return;
			const visible = Boolean(anchor && isAnchorActuallyVisible(anchor));
			setAnchorVisible((current) => (current === visible ? current : visible));
			setIsInView((current) => (current === visible ? current : visible));
		};

		const schedulePlacementUpdate = () => {
			if (disposed || placementFrame) return;
			placementFrame = window.requestAnimationFrame(() => {
				placementFrame = 0;
				updatePlacement();
			});
		};

		const scheduleVisibilityUpdate = () => {
			if (disposed || visibilityFrame) return;
			visibilityFrame = window.requestAnimationFrame(() => {
				visibilityFrame = 0;
				updateVisibility();
			});
		};

		const attachAnchor = () => {
			if (disposed) return;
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

			if (typeof window.IntersectionObserver !== "function") return;

			try {
				intersectionObserver = new window.IntersectionObserver(
					(entries) => {
						if (entries.some((entry) => entry.isIntersecting)) {
							onNearViewport();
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

		// Scroll is read-only; position changes are driven by layout/resize signals.
		window.addEventListener("scroll", scheduleVisibilityUpdate, {
			passive: true,
		});
		window.addEventListener("resize", schedulePlacementUpdate);
		attachAnchor();
		void document.fonts?.ready.then(() => {
			if (!disposed) schedulePlacementUpdate();
		});

		return () => {
			disposed = true;
			window.removeEventListener("scroll", scheduleVisibilityUpdate);
			window.removeEventListener("resize", schedulePlacementUpdate);
			mutationObserver?.disconnect();
			clearObservers();
			if (placementFrame) window.cancelAnimationFrame(placementFrame);
			if (visibilityFrame) window.cancelAnimationFrame(visibilityFrame);
		};
	}, [active, enabled, failed, onNearViewport, updateHostPlacement]);

	return { hostRef, anchorVisible, placementReady, isInView };
}
