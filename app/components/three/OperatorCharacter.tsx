import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

/**
 * A deliberately faceless, procedural synthetic operator.
 *
 * This remains the lightweight procedural fallback when the optional licensed
 * GLB is absent, unavailable, or fails to load. Keep its framing consistent
 * with the externally supplied operator model.
 */
export function OperatorCharacter({ active }: { active: boolean }) {
	const characterRef = useRef<THREE.Group>(null);
	const reactorRef = useRef<THREE.Mesh>(null);
	const reactorMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
	const visorMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
	const motionTimeRef = useRef(0);
	useFrame((_, delta) => {
		if (!active) return;

		const time = (motionTimeRef.current += Math.min(delta, 0.06));

		if (characterRef.current) {
			characterRef.current.position.y = -0.58 + Math.sin(time * 0.34) * 0.014;
			characterRef.current.rotation.y = Math.sin(time * 0.19) * 0.018;
		}

		if (reactorRef.current) {
			const pulse = 1 + Math.sin(time * 1.05) * 0.025;
			reactorRef.current.scale.setScalar(pulse);
		}

		if (reactorMaterialRef.current) {
			reactorMaterialRef.current.emissiveIntensity =
				0.72 + Math.sin(time * 1.05) * 0.14;
		}

		if (visorMaterialRef.current) {
			visorMaterialRef.current.emissiveIntensity =
				0.34 + Math.sin(time * 0.72) * 0.07;
		}
	});

	return (
		<group
			ref={characterRef}
			position={[0, -0.58, 0.22]}
			scale={[1.35, 1.22, 1.08]}
		>
			{/* Stylized synthetic neck and upper body; not a human likeness. */}
			<mesh position={[0, 0.23, 0.02]}>
				<cylinderGeometry args={[0.16, 0.2, 0.34, 8]} />
				<meshStandardMaterial
					color="#4b354d"
					metalness={0.86}
					roughness={0.3}
				/>
			</mesh>

			<mesh position={[0, -0.48, -0.01]} scale={[1, 1, 0.82]}>
				<cylinderGeometry args={[0.48, 0.67, 1.16, 10, 1]} />
				<meshStandardMaterial
					color="#302538"
					metalness={0.84}
					roughness={0.32}
				/>
			</mesh>

			{/* Layered chest armor. */}
			<mesh position={[0, -0.22, 0.33]} scale={[0.8, 0.95, 0.34]}>
				<dodecahedronGeometry args={[0.54, 0]} />
				<meshStandardMaterial
					color="#64405f"
					metalness={0.8}
					roughness={0.27}
				/>
			</mesh>
			<mesh position={[0, -0.72, 0.38]} scale={[0.55, 0.35, 0.22]}>
				<boxGeometry args={[1, 1, 0.35]} />
				<meshStandardMaterial
					color="#1c1822"
					metalness={0.88}
					roughness={0.34}
				/>
			</mesh>

			{/* Shoulder plates and mechanical arms. */}
			{([-1, 1] as const).map((side) => (
				<group key={side} position={[side * 0.55, -0.02, 0.02]}>
					<mesh
						position={[side * 0.02, 0.04, 0]}
						rotation={[0.12, 0, side * -0.22]}
						scale={[1.1, 0.74, 0.82]}
					>
						<dodecahedronGeometry args={[0.3, 0]} />
						<meshStandardMaterial
							color="#76506f"
							metalness={0.8}
							roughness={0.28}
						/>
					</mesh>
					<mesh
						position={[side * 0.13, -0.47, 0.01]}
						rotation={[0, 0, side * -0.12]}
					>
						<cylinderGeometry args={[0.13, 0.17, 0.7, 8]} />
						<meshStandardMaterial
							color="#33283b"
							metalness={0.88}
							roughness={0.34}
						/>
					</mesh>
					<mesh position={[side * 0.17, -0.85, 0.06]}>
						<dodecahedronGeometry args={[0.16, 0]} />
						<meshStandardMaterial
							color="#9b5a88"
							metalness={0.82}
							roughness={0.3}
						/>
					</mesh>
					<mesh position={[side * 0.04, -0.02, 0.25]}>
						<boxGeometry args={[0.08, 0.19, 0.025]} />
						<meshBasicMaterial color="#ef4c98" />
					</mesh>
				</group>
			))}

			{/* Helmet shell. The opaque visor keeps the character anonymous. */}
			<mesh position={[0, 0.81, 0.02]} scale={[0.82, 1.02, 0.78]}>
				<sphereGeometry args={[0.48, 24, 18]} />
				<meshStandardMaterial
					color="#49344f"
					metalness={0.9}
					roughness={0.24}
				/>
			</mesh>
			<mesh position={[0, 0.76, 0.38]} scale={[1.18, 0.43, 0.34]}>
				<sphereGeometry args={[0.31, 24, 16]} />
				<meshStandardMaterial
					color="#100d18"
					metalness={0.48}
					roughness={0.12}
				/>
			</mesh>
			<mesh position={[0, 0.78, 0.485]}>
				<boxGeometry args={[0.42, 0.025, 0.018]} />
				<meshStandardMaterial
					ref={visorMaterialRef}
					color="#f07ab6"
					emissive="#ff4fa7"
					emissiveIntensity={0.38}
					metalness={0.25}
					roughness={0.22}
				/>
			</mesh>

			{/* Industrial crown ridge and segmented cheek armor. */}
			<mesh position={[0, 1.2, 0.015]} rotation={[0.08, 0, 0]}>
				<boxGeometry args={[0.31, 0.09, 0.46]} />
				<meshStandardMaterial
					color="#8a4a78"
					metalness={0.82}
					roughness={0.24}
				/>
			</mesh>
			{([-1, 1] as const).map((side) => (
				<group key={side} position={[side * 0.4, 0.76, 0]}>
					<mesh rotation={[0, 0, Math.PI / 2]}>
						<cylinderGeometry args={[0.15, 0.15, 0.12, 12]} />
						<meshStandardMaterial
							color="#a85b90"
							metalness={0.86}
							roughness={0.25}
						/>
					</mesh>
					<mesh position={[0, 0, 0.075]}>
						<circleGeometry args={[0.075, 16]} />
						<meshBasicMaterial color="#f05ca7" />
					</mesh>
				</group>
			))}

			{/* Side fins and collar hardware add an industrial silhouette. */}
			{([-1, 1] as const).map((side) => (
				<group key={`fin-${side}`} position={[side * 0.38, 0.96, -0.01]}>
					<mesh
						rotation={[0, 0, side * -0.24]}
						position={[side * 0.055, 0.02, -0.12]}
					>
						<boxGeometry args={[0.12, 0.34, 0.18]} />
						<meshStandardMaterial
							color="#5a3a59"
							metalness={0.9}
							roughness={0.3}
						/>
					</mesh>
					<mesh position={[side * 0.055, 0.02, -0.018]}>
						<boxGeometry args={[0.025, 0.2, 0.018]} />
						<meshBasicMaterial color="#d94b96" />
					</mesh>
				</group>
			))}
			<mesh position={[0, 0.13, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
				<torusGeometry args={[0.22, 0.035, 5, 24]} />
				<meshStandardMaterial
					color="#9b5c8d"
					metalness={0.88}
					roughness={0.28}
				/>
			</mesh>

			{/* Segmented chest rails. */}
			<mesh position={[-0.2, -0.42, 0.49]} rotation={[0, 0, -0.13]}>
				<boxGeometry args={[0.2, 0.025, 0.018]} />
				<meshBasicMaterial color="#d477ad" />
			</mesh>
			<mesh position={[0.2, -0.42, 0.49]} rotation={[0, 0, 0.13]}>
				<boxGeometry args={[0.2, 0.025, 0.018]} />
				<meshBasicMaterial color="#d477ad" />
			</mesh>
			<mesh position={[0, -0.62, 0.48]}>
				<boxGeometry args={[0.44, 0.018, 0.018]} />
				<meshBasicMaterial color="#8d5c91" />
			</mesh>

			{/* Chest reactor. */}
			<mesh ref={reactorRef} position={[0, -0.13, 0.64]}>
				<octahedronGeometry args={[0.17, 0]} />
				<meshStandardMaterial
					ref={reactorMaterialRef}
					color="#ef4c98"
					emissive="#f02b91"
					emissiveIntensity={0.72}
					metalness={0.38}
					roughness={0.18}
				/>
			</mesh>
			<mesh position={[0, -0.13, 0.635]} rotation={[0.2, 0.2, 0.1]}>
				<torusGeometry args={[0.25, 0.018, 8, 40]} />
				<meshBasicMaterial color="#ff8bc6" />
			</mesh>
			<mesh position={[0, -0.36, 0.56]}>
				<boxGeometry args={[0.3, 0.025, 0.025]} />
				<meshBasicMaterial color="#c77bb2" />
			</mesh>
		</group>
	);
}
