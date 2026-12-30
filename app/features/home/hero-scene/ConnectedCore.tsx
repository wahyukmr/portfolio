import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import {
	getTechOrbitLayout,
	TECH_ORBIT_ANGULAR_SPEED,
	TECH_ORBIT_BOB_AMPLITUDE,
	TECH_ORBIT_BOB_FREQUENCY,
	TECH_ORBIT_INITIAL_ROTATION,
	TECH_ORBIT_TILT,
} from "./scene-layout";

const GRID_EXTENT = 2.85;
const GRID_STEP = 0.34;

function createGridGeometry() {
	const points: number[] = [];
	for (
		let value = -GRID_EXTENT;
		value <= GRID_EXTENT + 0.001;
		value += GRID_STEP
	) {
		points.push(-GRID_EXTENT, value, 0, GRID_EXTENT, value, 0);
		points.push(value, -GRID_EXTENT, 0, value, GRID_EXTENT, 0);
	}

	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute(
		"position",
		new THREE.Float32BufferAttribute(points, 3),
	);
	return geometry;
}

function createEllipseArcGeometry(
	radiusX: number,
	radiusY: number,
	startAngle: number,
	endAngle: number,
	tubeRadius: number,
	segments = 112,
) {
	const ellipse = new THREE.EllipseCurve(
		0,
		0,
		radiusX,
		radiusY,
		startAngle,
		endAngle,
		false,
		0,
	);
	const points = ellipse
		.getPoints(segments)
		.map((point) => new THREE.Vector3(point.x, point.y, 0));
	const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
	return new THREE.TubeGeometry(curve, segments, tubeRadius, 5, false);
}

function Connector({
	from,
	to,
	color,
}: {
	from: [number, number, number];
	to: [number, number, number];
	color: string;
}) {
	const geometry = useMemo(() => {
		const start = new THREE.Vector3(...from);
		const end = new THREE.Vector3(...to);
		const direction = end.clone().sub(start);
		const length = direction.length();
		return {
			length,
			midpoint: start.add(end).multiplyScalar(0.5),
			quaternion: new THREE.Quaternion().setFromUnitVectors(
				new THREE.Vector3(0, 1, 0),
				direction.normalize(),
			),
		};
	}, [from, to]);

	return (
		<mesh position={geometry.midpoint} quaternion={geometry.quaternion}>
			<cylinderGeometry args={[0.0028, 0.0028, geometry.length, 5]} />
			<meshBasicMaterial
				color={color}
				transparent
				opacity={0.22}
				depthWrite={false}
			/>
		</mesh>
	);
}

function CoreNode({
	position,
	color,
	shape,
}: {
	position: [number, number, number];
	color: string;
	shape: "diamond" | "ring" | "cube";
}) {
	return (
		<group position={position}>
			{shape === "diamond" ? (
				<mesh rotation={[0.35, 0.55, Math.PI / 4]}>
					<octahedronGeometry args={[0.064, 0]} />
					<meshStandardMaterial
						color="#2c2131"
						emissive={color}
						emissiveIntensity={0.28}
						metalness={0.72}
						roughness={0.34}
					/>
				</mesh>
			) : shape === "ring" ? (
				<mesh rotation={[Math.PI / 2.5, 0.35, 0.2]}>
					<torusGeometry args={[0.07, 0.005, 5, 24]} />
					<meshBasicMaterial color={color} transparent opacity={0.62} />
				</mesh>
			) : (
				<mesh rotation={[0.35, 0.55, 0.3]}>
					<boxGeometry args={[0.082, 0.082, 0.082]} />
					<meshStandardMaterial
						color="#28202d"
						emissive={color}
						emissiveIntensity={0.2}
						metalness={0.82}
						roughness={0.32}
					/>
				</mesh>
			)}
		</group>
	);
}

function OrbitMarker({
	position,
	color,
	scale = 1,
}: {
	position: [number, number, number];
	color: string;
	scale?: number;
}) {
	return (
		<group position={position} scale={scale}>
			<mesh>
				<sphereGeometry args={[0.018, 10, 8]} />
				<meshBasicMaterial color={color} toneMapped={false} />
			</mesh>
			<mesh rotation={[0.2, 0.35, 0.18]}>
				<torusGeometry args={[0.047, 0.003, 5, 24]} />
				<meshBasicMaterial color={color} transparent opacity={0.52} />
			</mesh>
		</group>
	);
}

/**
 * The structural field sits behind the operator and satellite orbit. Broken
 * elliptical sweeps replace rigid full rings; sparse markers add motion cues
 * without turning the background into a dense HUD or particle field.
 */
export function ConnectedCore({
	active,
	isCompactViewport = false,
	isPortrait = false,
}: {
	active: boolean;
	isCompactViewport?: boolean;
	isPortrait?: boolean;
}) {
	const assemblyRef = useRef<THREE.Group>(null);
	const orbitFrameRef = useRef<THREE.Group>(null);
	const gridGeometry = useMemo(() => createGridGeometry(), []);
	const motionTimeRef = useRef(0);
	const layout = getTechOrbitLayout(isCompactViewport, isPortrait);
	const orbitGeometry = useMemo(
		() => ({
			rose: createEllipseArcGeometry(
				layout.radiusX + 0.1,
				layout.radiusY + 0.1,
				-0.08 * Math.PI,
				1.12 * Math.PI,
				0.0052,
			),
			violet: createEllipseArcGeometry(
				layout.radiusX + 0.19,
				layout.radiusY + 0.15,
				1.22 * Math.PI,
				1.86 * Math.PI,
				0.0038,
			),
			cyan: createEllipseArcGeometry(
				layout.radiusX + 0.025,
				layout.radiusY + 0.035,
				0.48 * Math.PI,
				0.72 * Math.PI,
				0.0032,
				48,
			),
		}),
		[layout.radiusX, layout.radiusY],
	);

	useFrame((_, delta) => {
		if (!active) return;

		const safeDelta = Math.min(delta, 0.06);
		const time = (motionTimeRef.current += safeDelta);

		if (assemblyRef.current) {
			assemblyRef.current.position.y = THREE.MathUtils.damp(
				assemblyRef.current.position.y,
				Math.sin(time * TECH_ORBIT_BOB_FREQUENCY) * TECH_ORBIT_BOB_AMPLITUDE,
				1.8,
				safeDelta,
			);
		}

		if (orbitFrameRef.current) {
			orbitFrameRef.current.rotation.z = THREE.MathUtils.damp(
				orbitFrameRef.current.rotation.z,
				TECH_ORBIT_INITIAL_ROTATION + time * TECH_ORBIT_ANGULAR_SPEED,
				1.35,
				safeDelta,
			);
			orbitFrameRef.current.rotation.x = THREE.MathUtils.damp(
				orbitFrameRef.current.rotation.x,
				TECH_ORBIT_TILT[0] + Math.sin(time * 0.075) * 0.014,
				1.1,
				safeDelta,
			);
			orbitFrameRef.current.rotation.y = THREE.MathUtils.damp(
				orbitFrameRef.current.rotation.y,
				TECH_ORBIT_TILT[1] + Math.cos(time * 0.065) * 0.018,
				1.1,
				safeDelta,
			);
		}
	});

	const markerPosition = (
		angle: number,
		offset = 0,
	): [number, number, number] => [
		Math.cos(angle) * (layout.radiusX + offset),
		Math.sin(angle) * (layout.radiusY + offset * 0.55),
		0.012,
	];

	return (
		<group
			ref={assemblyRef}
			position={[0, 0, -1.08]}
			scale={isCompactViewport ? [0.96, 1, 1] : 1}
		>
			<lineSegments
				geometry={gridGeometry}
				position={[0, 0, -0.34]}
				rotation={[0.13, 0, 0]}
			>
				<lineBasicMaterial
					color="#a78bfa"
					transparent
					opacity={0.055}
					depthWrite={false}
				/>
			</lineSegments>

			<mesh rotation={[0.18, 0.35, Math.PI / 4]} scale={[1.02, 1.08, 1]}>
				<icosahedronGeometry args={[1.5, 0]} />
				<meshBasicMaterial
					color="#c4a4d8"
					wireframe
					transparent
					opacity={0.032}
					depthWrite={false}
				/>
			</mesh>

			<group
				ref={orbitFrameRef}
				position={[0, layout.centerY, 0.28]}
				rotation={[...TECH_ORBIT_TILT, TECH_ORBIT_INITIAL_ROTATION]}
			>
				<mesh geometry={orbitGeometry.rose}>
					<meshBasicMaterial
						color="#ff4da6"
						transparent
						opacity={0.46}
						depthWrite={false}
						toneMapped={false}
					/>
				</mesh>
				<mesh geometry={orbitGeometry.violet}>
					<meshBasicMaterial
						color="#a78bfa"
						transparent
						opacity={0.3}
						depthWrite={false}
						toneMapped={false}
					/>
				</mesh>
				<mesh geometry={orbitGeometry.cyan}>
					<meshBasicMaterial
						color="#38bdf8"
						transparent
						opacity={0.38}
						depthWrite={false}
						toneMapped={false}
					/>
				</mesh>

				<OrbitMarker
					position={markerPosition(0.2 * Math.PI, 0.1)}
					color="#ff8ac5"
				/>
				<OrbitMarker
					position={markerPosition(1.58 * Math.PI, 0.19)}
					color="#a78bfa"
					scale={0.86}
				/>
				<OrbitMarker
					position={markerPosition(0.63 * Math.PI, 0.025)}
					color="#38bdf8"
					scale={0.72}
				/>
			</group>

			<Connector
				from={[-1.68, 0.78, 0.02]}
				to={[-1.28, 0.55, 0.04]}
				color="#ff4da6"
			/>
			<Connector
				from={[1.68, 0.78, 0.02]}
				to={[1.28, 0.55, 0.04]}
				color="#38bdf8"
			/>
			<Connector
				from={[-1.68, -0.82, 0.02]}
				to={[-1.28, -0.56, 0.04]}
				color="#a78bfa"
			/>
			<Connector
				from={[1.68, -0.82, 0.02]}
				to={[1.28, -0.56, 0.04]}
				color="#ff4da6"
			/>

			<CoreNode
				position={[-1.72, 0.81, 0.06]}
				color="#ff4da6"
				shape="diamond"
			/>
			<CoreNode position={[1.72, 0.81, 0.06]} color="#38bdf8" shape="cube" />
			<CoreNode position={[-1.72, -0.85, 0.06]} color="#a78bfa" shape="ring" />
			<CoreNode
				position={[1.72, -0.85, 0.06]}
				color="#ff4da6"
				shape="diamond"
			/>
		</group>
	);
}
