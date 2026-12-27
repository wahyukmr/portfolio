import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

import { getOperatorModelTransform } from "./scene-layout";

const MODEL_URL = "/models/nexus-operator.glb";
const FRONT_OFFSET = 0.2;

function configureMeshoptLoader(loader: GLTFLoader) {
	loader.setMeshoptDecoder(MeshoptDecoder);
}

export function OperatorModel({
	active,
	interactive = true,
	isCompactViewport = false,
}: {
	active: boolean;
	interactive?: boolean;
	isCompactViewport?: boolean;
}) {
	const groupRef = useRef<THREE.Group>(null);
	const motionTimeRef = useRef(0);
	const gltf = useLoader(GLTFLoader, MODEL_URL, configureMeshoptLoader);

	const { instance, clonedMaterials } = useMemo(() => {
		const instance = cloneSkeleton(gltf.scene);
		instance.position.set(0, 0, 0);
		instance.scale.set(1, 1, 1);

		const bounds = new THREE.Box3().setFromObject(instance);
		const center = bounds.getCenter(new THREE.Vector3());
		const frame = getOperatorModelTransform(
			bounds.min.y,
			bounds.max.y,
			isCompactViewport,
		);

		instance.scale.setScalar(frame.scale);
		instance.position.set(
			-center.x * frame.scale,
			frame.positionY,
			-center.z * frame.scale + FRONT_OFFSET,
		);

		const clonedMaterials: THREE.Material[] = [];
		instance.traverse((object) => {
			if (!(object instanceof THREE.Mesh)) return;
			object.castShadow = false;
			object.receiveShadow = false;
			object.frustumCulled = true;
			const sourceMaterial = object.material;
			if (Array.isArray(sourceMaterial)) {
				const materials = sourceMaterial.map((material) =>
					createOperatorMaterial(material),
				);
				clonedMaterials.push(...materials);
				object.material = materials;
			} else {
				const material = createOperatorMaterial(sourceMaterial);
				clonedMaterials.push(material);
				object.material = material;
			}
		});

		return { instance, clonedMaterials };
	}, [gltf.scene, isCompactViewport]);

	useEffect(
		() => () => {
			for (const material of clonedMaterials) material.dispose();
		},
		[clonedMaterials],
	);

	useFrame((state, delta) => {
		const group = groupRef.current;
		if (!active || !group) return;

		const safeDelta = Math.min(delta, 0.06);
		const time = (motionTimeRef.current += safeDelta);
		const targetY = Math.sin(time * 0.34) * 0.01;
		const pointerRotationY = interactive ? state.pointer.x * 0.052 : 0;
		const targetRotationY = pointerRotationY + Math.sin(time * 0.2) * 0.014;
		const targetRotationX = interactive ? -state.pointer.y * 0.018 : 0;

		group.position.y = THREE.MathUtils.damp(
			group.position.y,
			targetY,
			1.8,
			safeDelta,
		);
		group.rotation.y = THREE.MathUtils.damp(
			group.rotation.y,
			targetRotationY,
			1.8,
			safeDelta,
		);
		group.rotation.x = THREE.MathUtils.damp(
			group.rotation.x,
			targetRotationX,
			1.8,
			safeDelta,
		);
	});

	return (
		<group ref={groupRef}>
			<primitive object={instance} />
		</group>
	);
}

function createOperatorMaterial(source: THREE.Material): THREE.Material {
	const material = source.clone();
	if ("color" in material && material.color instanceof THREE.Color) {
		material.color.lerp(new THREE.Color("#ff4da6"), 0.025);
	}
	return material;
}
