const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK_TYPE = 0x4e4f534a;
const HEADER_BYTES = 12;
const CHUNK_HEADER_BYTES = 8;
const KIB = 1024;

export const HERO_MODEL_BUDGETS = Object.freeze({
	fileBytes: 5 * 1024 * KIB,
	triangleCount: 12_000,
	meshCount: 16,
	materialCount: 12,
});

// This is an allowlist, not a denylist. Unknown extensions can change runtime
// parsing or rendering behaviour, so a new asset must be reviewed explicitly.
// MeshoptDecoder is configured in OperatorModel.tsx; WebP and mesh quantization
// are handled by modern browsers / Three.js GLTFLoader.
export const SUPPORTED_HERO_MODEL_EXTENSIONS = Object.freeze([
	"EXT_meshopt_compression",
	"EXT_texture_webp",
	"KHR_mesh_quantization",
]);

export function parseGlbDocument(input) {
	const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
	if (buffer.byteLength < HEADER_BYTES + CHUNK_HEADER_BYTES) {
		throw new Error(
			"GLB file is too small to contain a valid header and JSON chunk.",
		);
	}
	if (buffer.readUInt32LE(0) !== GLB_MAGIC) {
		throw new Error("Invalid GLB magic header; expected glTF.");
	}
	const version = buffer.readUInt32LE(4);
	if (version !== 2) {
		throw new Error(`Unsupported GLB version ${version}; expected version 2.`);
	}
	const declaredLength = buffer.readUInt32LE(8);
	if (declaredLength !== buffer.byteLength) {
		throw new Error(
			`GLB header length (${declaredLength}) does not match the file length (${buffer.byteLength}).`,
		);
	}

	let offset = HEADER_BYTES;
	let document;
	while (offset + CHUNK_HEADER_BYTES <= declaredLength) {
		const chunkLength = buffer.readUInt32LE(offset);
		const chunkType = buffer.readUInt32LE(offset + 4);
		const chunkStart = offset + CHUNK_HEADER_BYTES;
		const chunkEnd = chunkStart + chunkLength;
		if (chunkEnd > declaredLength) {
			throw new Error("GLB chunk extends beyond the declared file length.");
		}
		if (chunkType === JSON_CHUNK_TYPE) {
			try {
				document = JSON.parse(
					buffer.toString("utf8", chunkStart, chunkEnd).trim(),
				);
			} catch (error) {
				const detail = error instanceof Error ? error.message : String(error);
				throw new Error(`GLB JSON chunk could not be parsed: ${detail}`);
			}
			break;
		}
		offset = chunkEnd;
	}

	if (!document || document.asset?.version !== "2.0") {
		throw new Error("GLB does not contain a valid glTF 2.0 JSON document.");
	}
	return document;
}

function getAccessorCount(document, accessorIndex) {
	if (!Number.isInteger(accessorIndex) || accessorIndex < 0) return 0;
	return document.accessors?.[accessorIndex]?.count ?? 0;
}

export function inspectGlb(input) {
	const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
	const document = parseGlbDocument(buffer);
	let triangleCount = 0;

	for (const mesh of document.meshes ?? []) {
		for (const primitive of mesh.primitives ?? []) {
			const mode = primitive.mode ?? 4;
			const elementCount = Number.isInteger(primitive.indices)
				? getAccessorCount(document, primitive.indices)
				: getAccessorCount(document, primitive.attributes?.POSITION);

			if (mode === 4) triangleCount += Math.floor(elementCount / 3);
			else if (mode === 5 || mode === 6) {
				triangleCount += Math.max(0, elementCount - 2);
			}
		}
	}

	const externalResources = [
		...(document.buffers ?? []),
		...(document.images ?? []),
	]
		.map((resource) => resource.uri)
		.filter((uri) => typeof uri === "string" && !uri.startsWith("data:"));

	return {
		fileBytes: buffer.byteLength,
		triangleCount,
		meshCount: document.meshes?.length ?? 0,
		materialCount: document.materials?.length ?? 0,
		textureCount: document.textures?.length ?? 0,
		imageCount: document.images?.length ?? 0,
		nodeCount: document.nodes?.length ?? 0,
		animationCount: document.animations?.length ?? 0,
		externalResources,
		extensionsUsed: document.extensionsUsed ?? [],
		extensionsRequired: document.extensionsRequired ?? [],
		runtimeExtensions: [
			...new Set([
				...(document.extensionsUsed ?? []),
				...(document.extensionsRequired ?? []),
			]),
		],
		attribution: {
			title: document.asset?.extras?.title ?? "",
			author: document.asset?.extras?.author ?? "",
			source: document.asset?.extras?.source ?? "",
			license: document.asset?.extras?.license ?? "",
		},
	};
}

export function evaluateHeroModelBudgets(
	metrics,
	budgets = HERO_MODEL_BUDGETS,
) {
	const numericChecks = Object.entries(budgets).map(([key, budget]) => {
		const actual = metrics?.[key];
		return {
			key,
			label: {
				fileBytes: "Operator GLB file size",
				triangleCount: "Operator model triangles",
				meshCount: "Operator model meshes",
				materialCount: "Operator model materials",
			}[key],
			actual,
			budget,
			status:
				typeof actual !== "number"
					? "unavailable"
					: actual <= budget
						? "pass"
						: "fail",
		};
	});
	const runtimeExtensions =
		metrics?.runtimeExtensions ?? metrics?.extensionsUsed;
	const unsupportedExtensions = Array.isArray(runtimeExtensions)
		? runtimeExtensions.filter(
				(extension) => !SUPPORTED_HERO_MODEL_EXTENSIONS.includes(extension),
			)
		: null;
	const attribution = metrics?.attribution;
	const attributionFields = ["title", "author", "source", "license"];
	const missingAttribution = attributionFields.filter(
		(field) =>
			typeof attribution?.[field] !== "string" || !attribution[field].trim(),
	);
	return [
		...numericChecks,
		{
			key: "externalResources",
			label: "Self-contained GLB resources",
			actual:
				(metrics?.externalResources?.length ?? 0) === 0
					? "embedded"
					: metrics.externalResources.join(", "),
			budget: "No external requests",
			status: Array.isArray(metrics?.externalResources)
				? metrics.externalResources.length === 0
					? "pass"
					: "fail"
				: "unavailable",
		},
		{
			key: "runtimeExtensions",
			label: "Runtime-compatible glTF extensions",
			actual:
				unsupportedExtensions === null
					? "unavailable"
					: unsupportedExtensions.length === 0
						? "supported"
						: unsupportedExtensions.join(", "),
			budget: "Explicit runtime allowlist",
			status:
				unsupportedExtensions === null
					? "unavailable"
					: unsupportedExtensions.length === 0
						? "pass"
						: "fail",
		},
		{
			key: "attribution",
			label: "Embedded model attribution",
			actual:
				missingAttribution.length === 0
					? `${attribution.author}; ${attribution.license}`
					: `Missing ${missingAttribution.join(", ")}`,
			budget: "Title, author, source and license",
			status:
				missingAttribution.length === 0
					? "pass"
					: attribution
						? "fail"
						: "unavailable",
		},
	];
}

export function formatModelMetric(key, value) {
	if (!Number.isFinite(value) || value < 0) return "n/a";
	if (key === "fileBytes") {
		return value < KIB ? `${value} B` : `${(value / KIB).toFixed(1)} KiB`;
	}
	return new Intl.NumberFormat("en-US").format(value);
}
