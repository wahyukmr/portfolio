import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

/** Small, deliberately sparse industrial props around the operator. */
function DataModule({ active }: { active: boolean }) {
	const groupRef = useRef<THREE.Group>(null);

	useFrame((state) => {
		if (!active || !groupRef.current) return;
		const time = state.clock.elapsedTime;
		groupRef.current.position.y = 0.78 + Math.sin(time * 0.31) * 0.018;
		groupRef.current.rotation.z = -0.16 + Math.sin(time * 0.17) * 0.012;
	});

	return (
		<group
			ref={groupRef}
			position={[-1.92, 0.78, -0.28]}
			rotation={[0.08, 0.12, -0.16]}
			scale={0.76}
		>
			<mesh>
				<boxGeometry args={[0.62, 0.42, 0.1]} />
				<meshStandardMaterial
					color="#38283d"
					metalness={0.88}
					roughness={0.32}
				/>
			</mesh>
			<mesh position={[0, 0, 0.056]}>
				<boxGeometry args={[0.5, 0.3, 0.012]} />
				<meshBasicMaterial color="#1b1422" />
			</mesh>
			<mesh position={[-0.11, 0.07, 0.066]}>
				<boxGeometry args={[0.22, 0.018, 0.008]} />
				<meshBasicMaterial color="#f05b9f" />
			</mesh>
			<mesh position={[-0.105, 0.015, 0.066]}>
				<boxGeometry args={[0.19, 0.012, 0.008]} />
				<meshBasicMaterial color="#a974bd" />
			</mesh>
			<mesh position={[-0.14, -0.055, 0.066]}>
				<boxGeometry args={[0.26, 0.012, 0.008]} />
				<meshBasicMaterial color="#8e668e" />
			</mesh>
			<mesh position={[0.15, -0.075, 0.067]}>
				<boxGeometry args={[0.06, 0.06, 0.009]} />
				<meshBasicMaterial color="#ed4d9a" />
			</mesh>
			{([-1, 1] as const).map((side) => (
				<mesh key={side} position={[side * 0.24, 0.15, 0.066]}>
					<sphereGeometry args={[0.018, 6, 6]} />
					<meshBasicMaterial color="#f5a3ce" />
				</mesh>
			))}
		</group>
	);
}

function SignalPrism({ active }: { active: boolean }) {
	const groupRef = useRef<THREE.Group>(null);

	useFrame((state) => {
		if (!active || !groupRef.current) return;
		const time = state.clock.elapsedTime;
		groupRef.current.position.y = 0.98 + Math.sin(time * 0.24 + 1.4) * 0.022;
		groupRef.current.rotation.y = 0.25 + Math.sin(time * 0.13) * 0.035;
	});

	return (
		<group
			ref={groupRef}
			position={[1.94, 0.98, -0.34]}
			rotation={[0.28, 0.2, 0.18]}
			scale={0.78}
		>
			<mesh>
				<octahedronGeometry args={[0.2, 0]} />
				<meshStandardMaterial
					color="#d34b98"
					emissive="#8c245f"
					emissiveIntensity={0.34}
					metalness={0.72}
					roughness={0.23}
				/>
			</mesh>
			<mesh rotation={[0.4, 0.2, 0.1]}>
				<torusGeometry args={[0.3, 0.012, 5, 32]} />
				<meshBasicMaterial color="#f18bc2" />
			</mesh>
			<mesh rotation={[0.8, 0.1, 0.6]}>
				<torusGeometry args={[0.36, 0.007, 4, 32]} />
				<meshBasicMaterial color="#a67abc" transparent opacity={0.72} />
			</mesh>
			<mesh position={[0, -0.34, 0]}>
				<boxGeometry args={[0.18, 0.06, 0.12]} />
				<meshStandardMaterial
					color="#49344f"
					metalness={0.88}
					roughness={0.3}
				/>
			</mesh>
		</group>
	);
}

function RelayPod({ active }: { active: boolean }) {
	const groupRef = useRef<THREE.Group>(null);

	useFrame((state) => {
		if (!active || !groupRef.current) return;
		const time = state.clock.elapsedTime;
		groupRef.current.position.y = -1.08 + Math.sin(time * 0.28 + 2.1) * 0.014;
		groupRef.current.rotation.x = 0.12 + Math.sin(time * 0.16) * 0.014;
	});

	return (
		<group
			ref={groupRef}
			position={[1.92, -1.08, -0.24]}
			rotation={[0.12, -0.18, -0.2]}
			scale={0.72}
		>
			<mesh>
				<boxGeometry args={[0.46, 0.3, 0.2]} />
				<meshStandardMaterial
					color="#302438"
					metalness={0.9}
					roughness={0.34}
				/>
			</mesh>
			<mesh position={[0, 0, 0.108]}>
				<boxGeometry args={[0.31, 0.17, 0.014]} />
				<meshBasicMaterial color="#211627" />
			</mesh>
			<mesh position={[0, 0, 0.12]}>
				<boxGeometry args={[0.2, 0.018, 0.012]} />
				<meshBasicMaterial color="#ee5ca5" />
			</mesh>
			<mesh position={[-0.13, 0.12, 0.02]} rotation={[0, 0, -0.26]}>
				<cylinderGeometry args={[0.012, 0.012, 0.23, 5]} />
				<meshStandardMaterial
					color="#a77ab7"
					metalness={0.78}
					roughness={0.3}
				/>
			</mesh>
			<mesh position={[-0.13, 0.24, 0.02]}>
				<sphereGeometry args={[0.035, 8, 8]} />
				<meshBasicMaterial color="#ff80bd" />
			</mesh>
			<mesh position={[0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
				<cylinderGeometry args={[0.09, 0.09, 0.08, 8]} />
				<meshStandardMaterial
					color="#825276"
					metalness={0.88}
					roughness={0.26}
				/>
			</mesh>
		</group>
	);
}

export function TechArtifacts({ active }: { active: boolean }) {
	return (
		<group>
			<DataModule active={active} />
			<SignalPrism active={active} />
			<RelayPod active={active} />
		</group>
	);
}
