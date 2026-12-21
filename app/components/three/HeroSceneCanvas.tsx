import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

import { ConnectedCore } from "./ConnectedCore";
import { OperatorCharacter } from "./OperatorCharacter";
import { TechArtifacts } from "./TechArtifacts";

export type SceneQuality = "constrained" | "standard";

interface HeroSceneCanvasProps {
	onReady: () => void;
	onUnavailable: () => void;
	active: boolean;
	quality: SceneQuality;
}

function WebGLLifecycleGuard({ onUnavailable }: { onUnavailable: () => void }) {
	const gl = useThree((state) => state.gl);

	useEffect(() => {
		const canvas = gl.domElement;
		const handleContextLost = (event: Event) => {
			event.preventDefault();
			onUnavailable();
		};

		canvas.addEventListener("webglcontextlost", handleContextLost, {
			once: true,
		});

		if (gl.getContext().isContextLost()) {
			onUnavailable();
		}

		return () => {
			canvas.removeEventListener("webglcontextlost", handleContextLost);
		};
	}, [gl, onUnavailable]);

	return null;
}

/**
 * Demand-rendered ambient motion. The browser only receives a new render when
 * this scheduler requests one, capped at 30 FPS (24 FPS on constrained devices).
 * The scheduler stops when the hero leaves view or the document is backgrounded.
 */
function SceneActivity({
	active,
	quality,
}: {
	active: boolean;
	quality: SceneQuality;
}) {
	const invalidate = useThree((state) => state.invalidate);
	const framesPerSecond = quality === "constrained" ? 24 : 30;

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

		sync();
		document.addEventListener("visibilitychange", sync);

		return () => {
			stop();
			document.removeEventListener("visibilitychange", sync);
		};
	}, [active, framesPerSecond, invalidate]);

	return null;
}

export function HeroSceneCanvas({
	onReady,
	onUnavailable,
	active,
	quality,
}: HeroSceneCanvasProps) {
	const dpr: [number, number] =
		quality === "constrained" ? [0.7, 0.88] : [0.8, 1.08];

	return (
		<div className="h-full w-full" aria-hidden="true">
			<Canvas
				camera={{
					position: [0, 0.05, 7.2],
					fov: 35,
					near: 0.1,
					far: 24,
				}}
				dpr={dpr}
				fallback={null}
				frameloop="demand"
				gl={{
					alpha: true,
					antialias: false,
					depth: true,
					powerPreference: "low-power",
					preserveDrawingBuffer: false,
					stencil: false,
					toneMapping: THREE.ACESFilmicToneMapping,
				}}
				onCreated={({ gl }) => {
					if (gl.getContext().isContextLost()) {
						onUnavailable();
						return;
					}
					onReady();
				}}
				tabIndex={-1}
			>
				<ambientLight intensity={0.58} color="#f8eaf4" />
				<hemisphereLight args={["#f3a2d0", "#211625", 1.05]} />
				<directionalLight
					position={[3.8, 4.4, 5]}
					intensity={1.35}
					color="#ffe9f6"
				/>
				<pointLight
					position={[-3.2, 0.8, 2.6]}
					intensity={1.75}
					color="#ff4da6"
					distance={7}
				/>
				<pointLight
					position={[3.1, -1.2, 1.8]}
					intensity={0.72}
					color="#9b6bc7"
					distance={6}
				/>
				<WebGLLifecycleGuard onUnavailable={onUnavailable} />
				<SceneActivity active={active} quality={quality} />
				<ConnectedCore active={active} />
				<TechArtifacts active={active} />
				<OperatorCharacter active={active} />
			</Canvas>
		</div>
	);
}

export default HeroSceneCanvas;
