import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";

interface HeroSceneCanvasProps {
	onReady: () => void;
	onUnavailable: () => void;
}

function WebGLLifecycleGuard({ onReady, onUnavailable }: HeroSceneCanvasProps) {
	const gl = useThree((state) => state.gl);

	useEffect(() => {
		const canvas = gl.domElement;
		const handleContextLost = () => onUnavailable();

		if (gl.getContext().isContextLost()) {
			onUnavailable();
			return;
		}

		canvas.addEventListener("webglcontextlost", handleContextLost);
		onReady();

		return () => {
			canvas.removeEventListener("webglcontextlost", handleContextLost);
		};
	}, [gl, onReady, onUnavailable]);

	return null;
}

function SignalSculpture() {
	return (
		<>
			<ambientLight intensity={1.1} />
			<directionalLight intensity={1.8} position={[3.5, 4, 5]} />
			<pointLight color="#2DD4BF" intensity={4.5} position={[-3, -2, -2]} />

			<group rotation={[0.13, -0.2, -0.16]}>
				<mesh>
					<icosahedronGeometry args={[0.74, 1]} />
					<meshPhysicalMaterial
						clearcoat={0.72}
						color="#0F766E"
						flatShading
						metalness={0.58}
						roughness={0.27}
					/>
				</mesh>

				<mesh scale={1.009}>
					<icosahedronGeometry args={[0.74, 1]} />
					<meshBasicMaterial
						color="#99F6E4"
						opacity={0.28}
						transparent
						wireframe
					/>
				</mesh>

				<mesh rotation={[1.04, 0.32, 0.08]}>
					<torusGeometry args={[1.17, 0.012, 6, 144]} />
					<meshBasicMaterial color="#5EEAD4" opacity={0.78} transparent />
				</mesh>

				<mesh rotation={[-0.82, 0.12, 0.58]}>
					<torusGeometry args={[1.32, 0.009, 6, 144]} />
					<meshBasicMaterial color="#94A3B8" opacity={0.58} transparent />
				</mesh>

				<mesh rotation={[0.22, 0.9, 1.12]}>
					<torusGeometry args={[1.03, 0.008, 6, 128]} />
					<meshBasicMaterial color="#99F6E4" opacity={0.44} transparent />
				</mesh>

				<mesh position={[1.22, 0.34, 0.08]}>
					<icosahedronGeometry args={[0.075, 1]} />
					<meshStandardMaterial
						color="#CCFBF1"
						metalness={0.38}
						roughness={0.24}
					/>
				</mesh>

				<mesh position={[-0.92, -0.88, 0.28]}>
					<icosahedronGeometry args={[0.052, 1]} />
					<meshStandardMaterial
						color="#5EEAD4"
						metalness={0.3}
						roughness={0.3}
					/>
				</mesh>

				<mesh position={[-0.42, 1.23, -0.18]}>
					<sphereGeometry args={[0.034, 12, 8]} />
					<meshBasicMaterial color="#CCFBF1" />
				</mesh>
			</group>
		</>
	);
}

export function HeroSceneCanvas({
	onReady,
	onUnavailable,
}: HeroSceneCanvasProps) {
	return (
		<Canvas
			camera={{ far: 24, fov: 38, near: 0.1, position: [0, 0, 4.8] }}
			dpr={[1, 1.25]}
			fallback={null}
			frameloop="demand"
			gl={{
				alpha: true,
				antialias: false,
				depth: true,
				powerPreference: "low-power",
				preserveDrawingBuffer: false,
				stencil: false,
			}}
			tabIndex={-1}
		>
			<WebGLLifecycleGuard onReady={onReady} onUnavailable={onUnavailable} />
			<SignalSculpture />
		</Canvas>
	);
}
