import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

import {
	getTechOrbitLayout,
	TECH_ORBIT_ANGULAR_SPEED,
	TECH_ORBIT_BOB_AMPLITUDE,
	TECH_ORBIT_BOB_FREQUENCY,
	TECH_ORBIT_INITIAL_ROTATION,
	TECH_ORBIT_TILT,
} from "./scene-layout";

const ARTIFACT_DEPTH = -0.035;

type ArtifactKind = "react" | "typescript" | "vite" | "node";

interface ArtifactSpec {
	id: ArtifactKind;
	phase: number;
	accent: string;
	scale: number;
	rotation: [number, number, number];
}

const ARTIFACTS: ArtifactSpec[] = [
	{
		id: "react",
		phase: Math.PI * 0.25,
		accent: "#74c9e8",
		scale: 1.46,
		rotation: [0.12, 0.22, -0.1],
	},
	{
		id: "typescript",
		phase: Math.PI * 0.75,
		accent: "#a78bfa",
		scale: 1.5,
		rotation: [0.16, -0.22, 0.08],
	},
	{
		id: "vite",
		phase: Math.PI * 1.25,
		accent: "#ff4da6",
		scale: 1.48,
		rotation: [-0.16, 0.24, -0.08],
	},
	{
		id: "node",
		phase: Math.PI * 1.75,
		accent: "#8ebfc9",
		scale: 1.42,
		rotation: [0.18, 0.18, 0.12],
	},
];

function ReactAtom({ accent }: { accent: string }) {
	return (
		<group>
			<mesh>
				<sphereGeometry args={[0.052, 12, 10]} />
				<meshStandardMaterial
					color="#dcecf1"
					metalness={0.35}
					roughness={0.32}
				/>
			</mesh>
			{[0, Math.PI / 3, (Math.PI * 2) / 3].map((rotation) => (
				<mesh key={rotation} rotation={[0.24, rotation, -0.28]}>
					<torusGeometry args={[0.235, 0.011, 6, 40]} />
					<meshStandardMaterial
						color={accent}
						emissive={accent}
						emissiveIntensity={0.14}
						metalness={0.72}
						roughness={0.38}
					/>
				</mesh>
			))}
			<mesh position={[0.23, 0.02, 0.015]}>
				<sphereGeometry args={[0.026, 8, 8]} />
				<meshBasicMaterial color={accent} />
			</mesh>
		</group>
	);
}

function TypeScriptMonolith({ accent }: { accent: string }) {
	return (
		<group rotation={[0.08, -0.22, 0.08]}>
			<mesh rotation={[0.08, 0.12, 0]} scale={[0.78, 1, 0.48]}>
				<dodecahedronGeometry args={[0.27, 0]} />
				<meshStandardMaterial
					color="#302a3b"
					metalness={0.82}
					roughness={0.3}
					flatShading
				/>
			</mesh>
			<mesh position={[0, 0, 0.115]}>
				<boxGeometry args={[0.19, 0.26, 0.018]} />
				<meshStandardMaterial
					color="#171622"
					emissive={accent}
					emissiveIntensity={0.075}
					metalness={0.42}
					roughness={0.48}
				/>
			</mesh>
			{[-0.075, 0, 0.075].map((y, index) => (
				<mesh key={y} position={[-0.008, y, 0.128]}>
					<boxGeometry args={[index === 1 ? 0.105 : 0.135, 0.012, 0.006]} />
					<meshBasicMaterial
						color={index === 1 ? "#ff4da6" : accent}
						transparent
						opacity={index === 1 ? 0.76 : 0.5}
					/>
				</mesh>
			))}
			<mesh position={[0.11, 0.17, 0.025]}>
				<boxGeometry args={[0.018, 0.075, 0.018]} />
				<meshBasicMaterial color={accent} transparent opacity={0.72} />
			</mesh>
		</group>
	);
}

function VitePrism({ accent }: { accent: string }) {
	return (
		<group rotation={[0.18, 0.3, -0.12]}>
			<mesh rotation={[Math.PI / 2, 0, 0]}>
				<cylinderGeometry args={[0.245, 0.245, 0.19, 3, 1, false]} />
				<meshStandardMaterial
					color="#3a263b"
					emissive={accent}
					emissiveIntensity={0.11}
					metalness={0.76}
					roughness={0.32}
					flatShading
				/>
			</mesh>
			<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.006]}>
				<cylinderGeometry args={[0.251, 0.251, 0.194, 3, 1, false]} />
				<meshBasicMaterial
					color="#f4a9d0"
					wireframe
					transparent
					opacity={0.3}
				/>
			</mesh>
			<mesh position={[0, 0, 0.11]}>
				<octahedronGeometry args={[0.06, 0]} />
				<meshStandardMaterial
					color="#f5d9e9"
					emissive={accent}
					emissiveIntensity={0.2}
					metalness={0.5}
					roughness={0.24}
				/>
			</mesh>
		</group>
	);
}

function NodeSystemCore({ accent }: { accent: string }) {
	const satellites: Array<[number, number, number]> = [
		[-0.23, 0.12, 0.015],
		[0.22, 0.16, -0.01],
		[-0.15, -0.22, 0.02],
		[0.2, -0.2, 0],
	];

	return (
		<group>
			<mesh rotation={[0.28, 0.42, 0.12]}>
				<icosahedronGeometry args={[0.19, 1]} />
				<meshStandardMaterial
					color="#25303b"
					emissive={accent}
					emissiveIntensity={0.13}
					metalness={0.8}
					roughness={0.34}
					wireframe
				/>
			</mesh>
			<mesh>
				<octahedronGeometry args={[0.075, 0]} />
				<meshStandardMaterial
					color="#d8e7eb"
					metalness={0.45}
					roughness={0.3}
				/>
			</mesh>
			{satellites.map(([x, y, z]) => (
				<mesh key={`${x}-${y}`} position={[x, y, z]}>
					<sphereGeometry args={[0.031, 8, 8]} />
					<meshBasicMaterial color={accent} />
				</mesh>
			))}
		</group>
	);
}

function Artifact({
	spec,
	active,
	interactive,
	position,
	compact,
}: {
	spec: ArtifactSpec;
	active: boolean;
	interactive: boolean;
	position: [number, number, number];
	compact: boolean;
}) {
	const groupRef = useRef<THREE.Group>(null);
	const motionTimeRef = useRef(0);

	useFrame((state, delta) => {
		const group = groupRef.current;
		if (!group || !active) return;

		const safeDelta = Math.min(delta, 0.06);
		const time = (motionTimeRef.current += safeDelta);
		const targetRotationY =
			spec.rotation[1] +
			Math.sin(time * 0.22 + spec.phase) * 0.065 +
			(interactive ? state.pointer.x * 0.045 : 0);
		const targetRotationX =
			spec.rotation[0] +
			Math.cos(time * 0.19 + spec.phase) * 0.035 +
			(interactive ? -state.pointer.y * 0.028 : 0);

		group.position.z = THREE.MathUtils.damp(
			group.position.z,
			position[2] + Math.sin(time * 0.32 + spec.phase) * 0.055,
			2.2,
			safeDelta,
		);
		group.rotation.x = THREE.MathUtils.damp(
			group.rotation.x,
			targetRotationX,
			1.8,
			safeDelta,
		);
		group.rotation.y = THREE.MathUtils.damp(
			group.rotation.y,
			targetRotationY,
			1.8,
			safeDelta,
		);
	});

	return (
		<group
			ref={groupRef}
			position={position}
			scale={compact ? spec.scale * 0.84 : spec.scale}
		>
			{spec.id === "react" ? <ReactAtom accent={spec.accent} /> : null}
			{spec.id === "typescript" ? (
				<TypeScriptMonolith accent={spec.accent} />
			) : null}
			{spec.id === "vite" ? <VitePrism accent={spec.accent} /> : null}
			{spec.id === "node" ? <NodeSystemCore accent={spec.accent} /> : null}
		</group>
	);
}

/**
 * Four procedural technology forms orbit on one restrained elliptical path
 * behind the operator. Their larger silhouettes remain subordinate to the
 * character and share a single coordinated path rather than drifting alone.
 */
export function TechArtifacts({
	active,
	isCompactViewport = false,
	isPortrait = false,
	interactive = false,
}: {
	active: boolean;
	isCompactViewport?: boolean;
	isPortrait?: boolean;
	interactive?: boolean;
}) {
	const orbitRef = useRef<THREE.Group>(null);
	const motionTimeRef = useRef(0);
	const layout = getTechOrbitLayout(isCompactViewport, isPortrait);

	useFrame((_, delta) => {
		const orbit = orbitRef.current;
		if (!active || !orbit) return;

		const safeDelta = Math.min(delta, 0.06);
		const time = (motionTimeRef.current += safeDelta);
		orbit.rotation.z = THREE.MathUtils.damp(
			orbit.rotation.z,
			TECH_ORBIT_INITIAL_ROTATION + time * TECH_ORBIT_ANGULAR_SPEED,
			1.35,
			safeDelta,
		);
		orbit.rotation.x = THREE.MathUtils.damp(
			orbit.rotation.x,
			TECH_ORBIT_TILT[0] + Math.sin(time * 0.075) * 0.014,
			1.1,
			safeDelta,
		);
		orbit.rotation.y = THREE.MathUtils.damp(
			orbit.rotation.y,
			TECH_ORBIT_TILT[1] + Math.cos(time * 0.065) * 0.018,
			1.1,
			safeDelta,
		);
		orbit.position.y = THREE.MathUtils.damp(
			orbit.position.y,
			layout.centerY +
				Math.sin(time * TECH_ORBIT_BOB_FREQUENCY) * TECH_ORBIT_BOB_AMPLITUDE,
			1.8,
			safeDelta,
		);
	});

	return (
		<group
			ref={orbitRef}
			position={[0, layout.centerY, layout.depth]}
			rotation={[...TECH_ORBIT_TILT, TECH_ORBIT_INITIAL_ROTATION]}
		>
			{ARTIFACTS.map((spec) => {
				const x = Math.cos(spec.phase) * layout.radiusX;
				const y = Math.sin(spec.phase) * layout.radiusY;
				return (
					<Artifact
						key={spec.id}
						spec={spec}
						active={active}
						interactive={interactive}
						compact={isCompactViewport}
						position={[x, y, ARTIFACT_DEPTH + Math.cos(spec.phase) * 0.09]}
					/>
				);
			})}
		</group>
	);
}
