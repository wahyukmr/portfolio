import {
	Component,
	type ErrorInfo,
	lazy,
	type ReactNode,
	Suspense,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";

import { HeroVisualFallback } from "./HeroVisualFallback";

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

	componentDidCatch(error: Error, _errorInfo: ErrorInfo) {
		console.error(
			"The decorative hero scene failed. The static character illustration remains available.",
			error,
		);
		this.props.onFailure();
	}

	render() {
		return this.state.hasError ? null : this.props.children;
	}
}

type NavigatorWithCapabilities = Navigator & {
	deviceMemory?: number;
	connection?: {
		saveData?: boolean;
		effectiveType?: string;
	};
};

function getSceneQuality(): "constrained" | "standard" | null {
	const browser = navigator as NavigatorWithCapabilities;
	const memory = browser.deviceMemory;
	const logicalCores = browser.hardwareConcurrency;
	const connection = browser.connection;
	const requestsDataSaving = connection?.saveData === true;
	const verySlowConnection =
		connection?.effectiveType === "slow-2g" ||
		connection?.effectiveType === "2g";
	const veryLimitedMemory = typeof memory === "number" && memory <= 2;
	const veryLimitedCpu = typeof logicalCores === "number" && logicalCores <= 2;

	if (
		requestsDataSaving ||
		verySlowConnection ||
		veryLimitedMemory ||
		veryLimitedCpu
	) {
		return null;
	}

	const constrainedMemory = typeof memory === "number" && memory <= 4;
	const constrainedCpu = typeof logicalCores === "number" && logicalCores <= 4;
	const slowConnection = connection?.effectiveType === "3g";

	return constrainedMemory || constrainedCpu || slowConnection
		? "constrained"
		: "standard";
}

export function HeroVisual() {
	const containerRef = useRef<HTMLDivElement>(null);
	const [shouldLoadScene, setShouldLoadScene] = useState(false);
	const [isInView, setIsInView] = useState(false);
	const [sceneReady, setSceneReady] = useState(false);
	const [sceneFailed, setSceneFailed] = useState(false);
	const [sceneQuality, setSceneQuality] = useState<"constrained" | "standard">(
		"standard",
	);

	useEffect(() => {
		const container = containerRef.current;

		if (
			!container ||
			typeof window === "undefined" ||
			typeof window.matchMedia !== "function"
		) {
			return;
		}

		const sceneMedia = window.matchMedia(
			"(min-width: 64rem) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
		);
		let observer: IntersectionObserver | undefined;

		const updateSceneEligibility = () => {
			observer?.disconnect();
			observer = undefined;

			const quality = getSceneQuality();
			if (!sceneMedia.matches || quality === null) {
				setShouldLoadScene(false);
				setIsInView(false);
				setSceneReady(false);
				setSceneFailed(false);
				return;
			}

			setSceneQuality(quality);

			if (typeof window.IntersectionObserver !== "function") {
				setIsInView(true);
				setShouldLoadScene(true);
				return;
			}

			observer = new window.IntersectionObserver(
				(entries) => {
					const visible = entries.some((entry) => entry.isIntersecting);
					setIsInView(visible);

					if (visible) {
						setShouldLoadScene(true);
					}
				},
				{ rootMargin: "180px 0px", threshold: 0.01 },
			);
			observer.observe(container);
		};

		updateSceneEligibility();
		sceneMedia.addEventListener("change", updateSceneEligibility);

		return () => {
			sceneMedia.removeEventListener("change", updateSceneEligibility);
			observer?.disconnect();
		};
	}, []);

	const handleSceneReady = useCallback(() => {
		setSceneReady(true);
		setSceneFailed(false);
	}, []);

	const handleSceneFailure = useCallback(() => {
		setSceneReady(false);
		setSceneFailed(true);
	}, []);

	return (
		<div
			ref={containerRef}
			aria-hidden="true"
			className="hero-visual"
			data-scene-quality={sceneQuality}
			data-scene-state={
				sceneReady ? "ready" : sceneFailed ? "fallback" : "static"
			}
		>
			<div className="hero-visual__fallback-layer" data-visible={!sceneReady}>
				<HeroVisualFallback />
			</div>

			{shouldLoadScene && !sceneFailed ? (
				<div className="hero-visual__canvas-layer" data-ready={sceneReady}>
					<SceneErrorBoundary onFailure={handleSceneFailure}>
						<Suspense fallback={null}>
							<HeroSceneCanvas
								active={isInView}
								quality={sceneQuality}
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
