import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
	Component,
	type ReactNode,
	Suspense,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import * as THREE from "three";

import { reportRuntimeDiagnostic } from "~/lib/diagnostics/runtime-diagnostics";

import { ConnectedCore } from "./ConnectedCore";
import { OperatorCharacter } from "./OperatorCharacter";
import { OperatorModel } from "./OperatorModel";
import { TechArtifacts } from "./TechArtifacts";

export type SceneQuality = "constrained" | "standard";

interface HeroSceneCanvasProps {
	onReady: () => void;
	onUnavailable: (
		reason: "first-frame-context-lost" | "webgl-context-lost",
	) => void;
	active: boolean;
	quality: SceneQuality;
	isCompactViewport?: boolean;
	isPortrait?: boolean;
	interactive?: boolean;
}

interface ModelErrorBoundaryProps {
	children: ReactNode;
	fallback: ReactNode;
}

interface ModelErrorBoundaryState {
	hasError: boolean;
}

class ModelErrorBoundary extends Component<
	ModelErrorBoundaryProps,
	ModelErrorBoundaryState
> {
	state: ModelErrorBoundaryState = { hasError: false };

	static getDerivedStateFromError(): ModelErrorBoundaryState {
		return { hasError: true };
	}

	componentDidCatch(error: Error) {
		reportRuntimeDiagnostic({
			severity: "warning",
			source: "hero.model-fallback",
			error,
			message: "Optional operator model failed; using the procedural model.",
			context: { component: "operator-model" },
		});
	}

	render() {
		return this.state.hasError ? this.props.fallback : this.props.children;
	}
}

function SceneFirstFrameSignal({
	onReady,
	onUnavailable,
}: {
	onReady: () => void;
	onUnavailable: (
		reason: "first-frame-context-lost" | "webgl-context-lost",
	) => void;
}) {
	const gl = useThree((state) => state.gl);
	const notified = useRef(false);
	const confirmationFrame = useRef<number | null>(null);

	useEffect(
		() => () => {
			if (confirmationFrame.current !== null) {
				window.cancelAnimationFrame(confirmationFrame.current);
				confirmationFrame.current = null;
			}
		},
		[],
	);

	useFrame(() => {
		if (notified.current || confirmationFrame.current !== null) return;

		if (gl.getContext().isContextLost()) {
			notified.current = true;
			onUnavailable("first-frame-context-lost");
			return;
		}

		// useFrame runs before R3F's default renderer pass. Confirm in the next
		// browser frame, after that pass has had an opportunity to draw. The
		// Canvas stays in `always` mode during bootstrap, so this confirmation
		// cannot stall waiting for a second demand-loop invalidation.
		confirmationFrame.current = window.requestAnimationFrame(() => {
			confirmationFrame.current = null;
			if (notified.current) return;

			if (gl.getContext().isContextLost()) {
				notified.current = true;
				onUnavailable("first-frame-context-lost");
				return;
			}

			const bounds = gl.domElement.getBoundingClientRect();
			if (bounds.width <= 0 || bounds.height <= 0) return;
			if (gl.info.render.frame <= 0) return;

			notified.current = true;
			onReady();
		});
	});

	return null;
}

function WebGLLifecycleGuard({
	onUnavailable,
}: {
	onUnavailable: (reason: "webgl-context-lost") => void;
}) {
	const gl = useThree((state) => state.gl);

	useEffect(() => {
		const canvas = gl.domElement;
		const handleContextLost = (event: Event) => {
			event.preventDefault();
			onUnavailable("webgl-context-lost");
		};

		canvas.addEventListener("webglcontextlost", handleContextLost, {
			once: true,
		});

		if (gl.getContext().isContextLost()) {
			onUnavailable("webgl-context-lost");
		}

		return () => {
			canvas.removeEventListener("webglcontextlost", handleContextLost);
		};
	}, [gl, onUnavailable]);

	return null;
}

function SceneActivity({
	active,
	quality,
	isCompactViewport,
}: {
	active: boolean;
	quality: SceneQuality;
	isCompactViewport: boolean;
}) {
	const invalidate = useThree((state) => state.invalidate);
	const framesPerSecond = isCompactViewport
		? 30
		: quality === "constrained"
			? 24
			: 36;

	useEffect(() => {
		let timer: number | undefined;

		const stop = () => {
			if (timer !== undefined) {
				window.clearInterval(timer);
				timer = undefined;
			}
		};

		const sync = () => {
			stop();
			if (!active || document.hidden) return;

			invalidate();
			timer = window.setInterval(invalidate, 1000 / framesPerSecond);
		};
		const handlePageHide = () => stop();
		const handlePageShow = () => sync();

		sync();
		document.addEventListener("visibilitychange", sync);
		window.addEventListener("pagehide", handlePageHide);
		window.addEventListener("pageshow", handlePageShow);

		return () => {
			stop();
			document.removeEventListener("visibilitychange", sync);
			window.removeEventListener("pagehide", handlePageHide);
			window.removeEventListener("pageshow", handlePageShow);
		};
	}, [active, framesPerSecond, invalidate]);

	return null;
}

function PointerSignalBridge({ enabled }: { enabled: boolean }) {
	const gl = useThree((state) => state.gl);
	const pointer = useThree((state) => state.pointer);

	useEffect(() => {
		if (!enabled) {
			pointer.set(0, 0);
			return;
		}

		const updatePointer = (event: PointerEvent) => {
			const bounds = gl.domElement.getBoundingClientRect();
			if (bounds.width <= 0 || bounds.height <= 0) return;
			const insideCanvas =
				event.clientX >= bounds.left &&
				event.clientX <= bounds.right &&
				event.clientY >= bounds.top &&
				event.clientY <= bounds.bottom;
			if (!insideCanvas) {
				pointer.set(0, 0);
				return;
			}
			pointer.set(
				((event.clientX - bounds.left) / bounds.width) * 2 - 1,
				-((event.clientY - bounds.top) / bounds.height) * 2 + 1,
			);
		};
		const resetPointer = () => pointer.set(0, 0);

		// The persistent Canvas is intentionally pointer-transparent so DOM
		// controls remain usable. Window-level tracking still provides subtle
		// parallax over the visual anchor without intercepting those controls.
		window.addEventListener("pointermove", updatePointer, { passive: true });
		window.addEventListener("blur", resetPointer);
		return () => {
			window.removeEventListener("pointermove", updatePointer);
			window.removeEventListener("blur", resetPointer);
			resetPointer();
		};
	}, [enabled, gl, pointer]);

	return null;
}

function SceneOperator({
	active,
	interactive,
	isCompactViewport,
}: {
	active: boolean;
	interactive: boolean;
	isCompactViewport: boolean;
}) {
	if (!__HAS_OPERATOR_GLB__) {
		return <OperatorCharacter active={active} />;
	}

	return (
		<ModelErrorBoundary fallback={<OperatorCharacter active={active} />}>
			<Suspense fallback={<OperatorCharacter active={active} />}>
				<OperatorModel
					active={active}
					interactive={interactive}
					isCompactViewport={isCompactViewport}
				/>
			</Suspense>
		</ModelErrorBoundary>
	);
}

export function HeroSceneCanvas({
	onReady,
	onUnavailable,
	active,
	quality,
	isCompactViewport = false,
	isPortrait = false,
	interactive = true,
}: HeroSceneCanvasProps) {
	const [firstFramePresented, setFirstFramePresented] = useState(false);
	const handleFirstFrameReady = useCallback(() => {
		setFirstFramePresented(true);
		onReady();
	}, [onReady]);

	// Keep the render loop alive until R3F has produced its first frame. After
	// that bootstrap frame, the visibility-aware demand scheduler takes over.
	const frameloop = firstFramePresented ? "demand" : "always";

	// DPR is capped so sharper edges do not multiply mobile GPU cost.
	const dpr: [number, number] =
		quality === "constrained" ? [1, 1.35] : [1.15, 1.75];

	// Keep a stable bust frame across viewports; the compact camera setback is
	// deliberately small, while DPR and orbit radii carry most of the adaptation.
	const cameraZ = isCompactViewport ? 6.55 : 6.45;

	return (
		<div className="h-full w-full" aria-hidden="true">
			<Canvas
				camera={{
					position: [0, 0.08, cameraZ],
					fov: 35,
					near: 0.1,
					far: 24,
				}}
				dpr={dpr}
				fallback={null}
				frameloop={frameloop}
				gl={{
					alpha: true,
					antialias: true,
					depth: true,
					powerPreference:
						quality === "constrained" ? "low-power" : "high-performance",
					// View Transition snapshots need the last presented WebGL frame to
					// remain readable. Keep this enabled only where the browser supports
					// native snapshots; other browsers retain the default fast path.
					preserveDrawingBuffer:
						typeof document !== "undefined" &&
						typeof document.startViewTransition === "function",
					stencil: false,
					toneMapping: THREE.ACESFilmicToneMapping,
					toneMappingExposure: 1,
				}}
				tabIndex={-1}
			>
				{/* Preserve authored PBR material; rim lights are accents, not wash. */}
				<ambientLight intensity={0.44} color="#f2e5ef" />
				<hemisphereLight args={["#d8c1e8", "#17131d", 0.68]} />

				{/* Front-right key light */}
				<directionalLight
					position={[2.8, 3.8, 5.5]}
					intensity={1.55}
					color="#ffffff"
				/>

				{/* Rose Signal rim light (left) */}
				<pointLight
					position={[-3.0, 1.1, 2.2]}
					intensity={0.92}
					color="#ff4da6"
					distance={8}
				/>

				{/* Cyber Cyan rim light (right back) */}
				<pointLight
					position={[3.0, 0.9, -1.5]}
					intensity={0.62}
					color="#38bdf8"
					distance={8}
				/>

				<SceneFirstFrameSignal
					onReady={handleFirstFrameReady}
					onUnavailable={onUnavailable}
				/>
				<WebGLLifecycleGuard onUnavailable={onUnavailable} />
				<PointerSignalBridge enabled={active && interactive} />
				<SceneActivity
					active={active}
					quality={quality}
					isCompactViewport={isCompactViewport}
				/>
				<ConnectedCore
					active={active}
					isCompactViewport={isCompactViewport}
					isPortrait={isPortrait}
				/>
				<TechArtifacts
					active={active}
					isCompactViewport={isCompactViewport}
					isPortrait={isPortrait}
					interactive={interactive}
				/>
				<SceneOperator
					active={active}
					interactive={interactive}
					isCompactViewport={isCompactViewport}
				/>
			</Canvas>
		</div>
	);
}

export default HeroSceneCanvas;
