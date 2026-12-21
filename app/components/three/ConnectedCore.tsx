import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

interface TechNodeProps {
	position: [number, number, number];
	kind: "diamond" | "cube" | "ring";
	tint?: string;
	scale?: number;
}

function TechNode({
	position,
	kind,
	tint = "#f06aa9",
	scale = 1,
}: TechNodeProps) {
	return (
		<group position={position} scale={scale}>
			{kind === "diamond" ? (
				<mesh rotation={[0.35, 0.55, Math.PI / 4]}>
					<octahedronGeometry args={[0.16, 0]} />
					<meshStandardMaterial
						color={tint}
						emissive={tint}
						emissiveIntensity={0.32}
						metalness={0.72}
						roughness={0.26}
					/>
				</mesh>
			) : kind === "cube" ? (
				<mesh rotation={[0.35, 0.55, 0.3]}>
					<boxGeometry args={[0.22, 0.22, 0.22]} />
					<meshStandardMaterial
						color="#302435"
						emissive={tint}
						emissiveIntensity={0.22}
						metalness={0.88}
						roughness={0.3}
					/>
				</mesh>
			) : (
				<mesh rotation={[Math.PI / 2.8, 0.4, 0.1]}>
					<torusGeometry args={[0.17, 0.014, 6, 32]} />
					<meshBasicMaterial color={tint} />
				</mesh>
			)}
			<mesh scale={0.34}>
				<sphereGeometry args={[0.34, 8, 8]} />
				<meshBasicMaterial color={tint} transparent opacity={0.24} />
			</mesh>
		</group>
	);
}

function Connector({
	from,
	to,
	color = "#ec70b0",
}: {
	from: [number, number, number];
	to: [number, number, number];
	color?: string;
}) {
	const geometry = useMemo(() => {
		const start = new THREE.Vector3(...from);
		const end = new THREE.Vector3(...to);
		const direction = end.clone().sub(start);
		const length = direction.length();
		const midpoint = start.clone().add(end).multiplyScalar(0.5);
		const quaternion = new THREE.Quaternion().setFromUnitVectors(
			new THREE.Vector3(0, 1, 0),
			direction.normalize(),
		);

		return { length, midpoint, quaternion };
	}, [from, to]);

	return (
		<mesh position={geometry.midpoint} quaternion={geometry.quaternion}>
			<cylinderGeometry args={[0.006, 0.006, geometry.length, 5]} />
			<meshBasicMaterial color={color} transparent opacity={0.62} />
		</mesh>
	);
}

/**
 * Connected Core is the structural field behind the central operator.
 * It uses low-segment geometry and no texture downloads or post-processing.
 */
export function ConnectedCore({ active }: { active: boolean }) {
	const assemblyRef = useRef<THREE.Group>(null);
	const primaryRingRef = useRef<THREE.Mesh>(null);
	const secondaryRingRef = useRef<THREE.Mesh>(null);
	const outerRingRef = useRef<THREE.Mesh>(null);
	useFrame((state) => {
		if (!active) return;
		const time = state.clock.elapsedTime;

		if (assemblyRef.current) {
			assemblyRef.current.position.y = Math.sin(time * 0.34) * 0.026;
			assemblyRef.current.rotation.y = Math.sin(time * 0.17) * 0.018;
		}
		if (primaryRingRef.current) {
			primaryRingRef.current.rotation.z = time * 0.035;
		}
		if (secondaryRingRef.current) {
			secondaryRingRef.current.rotation.x =
				-0.48 + Math.sin(time * 0.15) * 0.025;
			secondaryRingRef.current.rotation.z = -time * 0.026;
		}
		if (outerRingRef.current) {
			outerRingRef.current.rotation.y = 0.62 + time * 0.018;
		}
	});

	return (
		<group ref={assemblyRef} position={[0, 0.02, -0.48]}>
			<mesh ref={primaryRingRef} rotation={[0.78, 0.24, -0.38]}>
				<torusGeometry args={[1.62, 0.018, 6, 112]} />
				<meshStandardMaterial
					color="#e94d9b"
					emissive="#d42d82"
					emissiveIntensity={0.32}
					metalness={0.8}
					roughness={0.24}
				/>
			</mesh>
			<mesh ref={secondaryRingRef} rotation={[-0.48, 0.12, 0.42]}>
				<torusGeometry args={[1.82, 0.012, 6, 112]} />
				<meshStandardMaterial
					color="#ad70bb"
					emissive="#7d3b91"
					emissiveIntensity={0.22}
					metalness={0.74}
					roughness={0.28}
				/>
			</mesh>
			<mesh ref={outerRingRef} rotation={[0.2, 0.62, 0.08]}>
				<torusGeometry args={[2.04, 0.008, 5, 112]} />
				<meshBasicMaterial color="#f1a4d0" transparent opacity={0.42} />
			</mesh>

			<mesh rotation={[0.18, 0.35, Math.PI / 4]}>
				<icosahedronGeometry args={[1.46, 0]} />
				<meshBasicMaterial
					color="#e78bbc"
					wireframe
					transparent
					opacity={0.11}
				/>
			</mesh>

			<Connector from={[-1.62, 0.82, 0.05]} to={[-0.92, 0.45, 0.12]} />
			<Connector
				from={[1.62, 0.8, 0.05]}
				to={[0.92, 0.42, 0.12]}
				color="#b887cb"
			/>
			<Connector
				from={[-1.68, -0.84, 0.04]}
				to={[-0.9, -0.5, 0.16]}
				color="#b887cb"
			/>
			<Connector from={[1.66, -0.82, 0.04]} to={[0.9, -0.52, 0.16]} />
			<TechNode position={[-1.72, 0.92, 0.08]} kind="diamond" scale={1.05} />
			<TechNode position={[1.73, 0.88, 0.06]} kind="cube" tint="#b887cb" />
			<TechNode position={[-1.75, -0.9, 0.1]} kind="ring" tint="#bd79b8" />
			<TechNode
				position={[1.76, -0.9, 0.1]}
				kind="diamond"
				tint="#e7a2cf"
				scale={0.92}
			/>
			<TechNode position={[-0.78, 1.55, -0.3]} kind="cube" scale={0.7} />
			<TechNode
				position={[0.82, -1.52, -0.22]}
				kind="ring"
				tint="#a77cc4"
				scale={0.72}
			/>
		</group>
	);
}
