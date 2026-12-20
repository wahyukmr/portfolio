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
			"The decorative hero scene failed to render. The static illustration remains available.",
			error,
		);
		this.props.onFailure();
	}

	render() {
		return this.state.hasError ? null : this.props.children;
	}
}

function HeroVisualFallback() {
	return (
		<svg
			aria-hidden="true"
			className="hero-visual__fallback"
			fill="none"
			viewBox="0 0 320 320"
			xmlns="http://w3.org"
		>
			<defs>
				<radialGradient id="hero-core-fill" cx="50%" cy="50%" r="60%">
					<stop offset="0" stopColor="#99F6E4" stopOpacity="0.9" />
					<stop offset="0.58" stopColor="#0F766E" stopOpacity="0.76" />
					<stop offset="1" stopColor="#134E4A" stopOpacity="0.9" />
				</radialGradient>
			</defs>

			<g stroke="#5EEAD4" strokeLinecap="round" strokeWidth="1.35">
				<ellipse
					className="hero-visual__orbit-cw"
					cx="160"
					cy="160"
					opacity="0.55"
					rx="128"
					ry="48"
				/>
				<ellipse
					className="hero-visual__orbit-ccw"
					cx="160"
					cy="160"
					opacity="0.42"
					rx="128"
					ry="48"
					transform="rotate(62 160 160)"
				/>
				<ellipse
					className="hero-visual__orbit-cw-slow"
					cx="160"
					cy="160"
					opacity="0.32"
					rx="128"
					ry="48"
					transform="rotate(-62 160 160)"
				/>
				<path d="M160 25V295M25 160H295" opacity="0.12" />
			</g>

			<path
				d="M160 88 216 121 226 185 160 232 94 185 104 121Z"
				fill="url(#hero-core-fill)"
				stroke="#99F6E4"
				strokeOpacity="0.8"
				strokeWidth="1.4"
			/>
			<path
				d="m160 88 0 144m56-111-112 64m122 0-132-64"
				stroke="#CCFBF1"
				strokeOpacity="0.48"
				strokeWidth="1.1"
			/>
			<circle
				className="hero-visual__core-pulse"
				cx="160"
				cy="160"
				r="13"
				fill="#CCFBF1"
				fillOpacity="0.85"
			/>
			<g className="hero-visual__satellites">
				<circle cx="275" cy="113" r="5" fill="#5EEAD4" />
				<circle cx="68" cy="207" r="4" fill="#99F6E4" />
				<circle cx="147" cy="27" r="3.5" fill="#5EEAD4" />
			</g>
		</svg>
	);
}

export function HeroVisual() {
	const containerRef = useRef<HTMLDivElement>(null);
	const [shouldLoadScene, setShouldLoadScene] = useState(false);
	const [sceneReady, setSceneReady] = useState(false);
	const [sceneFailed, setSceneFailed] = useState(false);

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

			if (
				!sceneMedia.matches ||
				typeof window.IntersectionObserver !== "function"
			) {
				setShouldLoadScene(false);
				setSceneReady(false);
				setSceneFailed(false);
				return;
			}

			setSceneFailed(false);
			observer = new window.IntersectionObserver(
				(entries, currentObserver) => {
					if (entries.some((entry) => entry.isIntersecting)) {
						setShouldLoadScene(true);
						currentObserver.disconnect();
					}
				},
				{ rootMargin: "160px" },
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
