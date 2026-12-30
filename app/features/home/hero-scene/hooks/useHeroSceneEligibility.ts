import { useEffect, useState } from "react";

import { type HeroScenePolicy, resolveHeroScenePolicy } from "../scene-policy";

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

function bindMediaQuery(
	media: MediaQueryList,
	handler: () => void,
): () => void {
	if (typeof media.addEventListener === "function") {
		media.addEventListener("change", handler);
		return () => media.removeEventListener("change", handler);
	}

	media.addListener(handler);
	return () => media.removeListener(handler);
}

export interface HeroSceneEligibility {
	policy: HeroScenePolicy;
	portrait: boolean;
	finePointer: boolean;
}

/** Owns browser capability and media-query subscriptions for the Home scene. */
export function useHeroSceneEligibility(
	active: boolean,
): HeroSceneEligibility | null {
	const [eligibility, setEligibility] = useState<HeroSceneEligibility | null>(
		null,
	);

	useEffect(() => {
		if (!active || typeof window.matchMedia !== "function") return;

		const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
		const compactMedia = window.matchMedia("(max-width: 63.999rem)");
		const portraitMedia = window.matchMedia("(orientation: portrait)");
		const pointerMedia = window.matchMedia("(pointer: fine)");
		const browser = navigator as NavigatorWithCapabilities;
		const connection = browser.connection;
		let disposed = false;

		const updatePolicy = () => {
			if (disposed) return;
			const policy = resolveHeroScenePolicy({
				reducedMotion: motionMedia.matches,
				saveData: connection?.saveData === true,
				effectiveType: connection?.effectiveType,
				deviceMemory: browser.deviceMemory,
				hardwareConcurrency: browser.hardwareConcurrency,
				viewportWidth: window.innerWidth,
				// The real Canvas and its ErrorBoundary test actual context creation.
				// Do not create an extra WebGL context merely as a capability probe.
				webglAvailable: true,
			});
			setEligibility({
				policy,
				portrait: portraitMedia.matches,
				finePointer: pointerMedia.matches,
			});
		};

		const unbindMotion = bindMediaQuery(motionMedia, updatePolicy);
		const unbindCompact = bindMediaQuery(compactMedia, updatePolicy);
		const unbindPortrait = bindMediaQuery(portraitMedia, updatePolicy);
		const unbindPointer = bindMediaQuery(pointerMedia, updatePolicy);
		connection?.addEventListener?.("change", updatePolicy);
		window.addEventListener("resize", updatePolicy);
		updatePolicy();

		return () => {
			disposed = true;
			unbindMotion();
			unbindCompact();
			unbindPortrait();
			unbindPointer();
			connection?.removeEventListener?.("change", updatePolicy);
			window.removeEventListener("resize", updatePolicy);
		};
	}, [active]);

	return eligibility;
}
