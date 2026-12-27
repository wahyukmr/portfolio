import { createContext, type ReactNode, useContext, useState } from "react";

export type HeroSceneState = "static" | "loading" | "ready" | "fallback";
export type HeroSceneQuality = "constrained" | "standard";

interface HeroSceneStatus {
	state: HeroSceneState;
	quality: HeroSceneQuality;
}

interface HeroSceneStatusContextValue extends HeroSceneStatus {
	setStatus: (status: HeroSceneStatus) => void;
}

const DEFAULT_STATUS: HeroSceneStatus = {
	state: "static",
	quality: "standard",
};

const HeroSceneStatusContext =
	createContext<HeroSceneStatusContextValue | null>(null);

export function HeroSceneStatusProvider({ children }: { children: ReactNode }) {
	const [status, setStatus] = useState<HeroSceneStatus>(DEFAULT_STATUS);

	return (
		<HeroSceneStatusContext.Provider value={{ ...status, setStatus }}>
			{children}
		</HeroSceneStatusContext.Provider>
	);
}

export function useHeroSceneStatus() {
	const context = useContext(HeroSceneStatusContext);
	return context ?? { ...DEFAULT_STATUS, setStatus: () => undefined };
}
