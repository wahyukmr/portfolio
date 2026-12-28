import {
	existsSync,
	mkdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	statSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
	parseProjectMarkdown,
	renderProjectMarkdown,
} from "../../app/features/projects/content/project-content.ts";
import { discoverLocalizedContentEntries } from "./collection-discovery.mjs";
import { PROJECTS_COLLECTION } from "./collection-registry.mjs";

const PROJECT_ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const SUPPORTED_IMAGE_EXTENSIONS = new Set([
	".png",
	".jpg",
	".jpeg",
	".webp",
	".avif",
]);
const COVER_IMPORT_PLACEHOLDER = "__GENERATED_COVER_IMPORT__";

function toPosixPath(value) {
	return value.split(path.sep).join("/");
}

function isPathInside(parentPath, candidatePath) {
	const relativePath = path.relative(parentPath, candidatePath);
	return (
		relativePath !== "" &&
		relativePath !== ".." &&
		!relativePath.startsWith(`..${path.sep}`) &&
		!path.isAbsolute(relativePath)
	);
}

function resolveCover(contentRoot, slug, relativePath, markdownPath) {
	if (!relativePath) return undefined;

	const cleanPath = relativePath.replace(/^\.\//, "");
	const segments = cleanPath.split(/[\\/]/);
	if (
		path.isAbsolute(cleanPath) ||
		/^[a-z][a-z\d+.-]*:/i.test(cleanPath) ||
		cleanPath.includes("\\") ||
		segments.some((segment) => !segment || segment === "." || segment === "..")
	) {
		throw new Error(
			`Invalid project cover path in ${markdownPath}: ${relativePath}`,
		);
	}

	const extension = path.extname(cleanPath).toLowerCase();
	if (!SUPPORTED_IMAGE_EXTENSIONS.has(extension)) {
		throw new Error(
			`Unsupported project cover extension in ${markdownPath}: ${extension}`,
		);
	}

	const projectDirectory = path.join(contentRoot, slug);
	const absolutePath = path.resolve(projectDirectory, cleanPath);
	if (!isPathInside(projectDirectory, absolutePath)) {
		throw new Error(
			`Project cover escapes its content directory: ${markdownPath}`,
		);
	}

	if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) {
		throw new Error(
			`Project cover not found in ${markdownPath}: ${relativePath}`,
		);
	}

	const realProjectDirectory = realpathSync(projectDirectory);
	const realCoverPath = realpathSync(absolutePath);
	if (!isPathInside(realProjectDirectory, realCoverPath)) {
		throw new Error(
			`Project cover resolves outside its content directory: ${markdownPath}`,
		);
	}

	return absolutePath;
}

function serializeProject(project, coverImportName) {
	const serialized = JSON.stringify(project, null, 2);
	if (!coverImportName) return serialized;

	return serialized.replace(
		`"coverUrl": "${COVER_IMPORT_PLACEHOLDER}"`,
		`"coverUrl": ${coverImportName}`,
	);
}

function writeGeneratedFile(outputFile, source) {
	const generatedDirectory = path.dirname(outputFile);
	mkdirSync(generatedDirectory, { recursive: true });

	const currentSource = existsSync(outputFile)
		? readFileSync(outputFile, "utf8")
		: undefined;
	if (currentSource === source) return false;

	const temporaryFile = `${outputFile}.${process.pid}.tmp`;
	try {
		writeFileSync(temporaryFile, source, "utf8");
		renameSync(temporaryFile, outputFile);
	} finally {
		if (existsSync(temporaryFile)) {
			try {
				unlinkSync(temporaryFile);
			} catch {
				// The temporary file may already have been renamed.
			}
		}
	}

	return true;
}

/**
 * Compile all localized project Markdown files into a Vite-compatible module.
 * Filesystem discovery is shared with route generation; project schema and
 * cover-asset handling remain owned by this feature-specific compiler.
 * @param {{root?: string, contentRoot?: string, generatedFile?: string}} options
 */
export function generateProjectContent({
	root = PROJECT_ROOT,
	contentRoot,
	generatedFile = path.join(root, "app", "generated", "projects.ts"),
} = {}) {
	const absoluteContentRoot = path.resolve(
		contentRoot ?? path.join(root, PROJECTS_COLLECTION.sourceDirectory),
	);
	const absoluteGeneratedFile = path.resolve(generatedFile);
	const generatedDirectory = path.dirname(absoluteGeneratedFile);
	const localizedEntries = discoverLocalizedContentEntries({
		root,
		collection: PROJECTS_COLLECTION,
		contentRoot: absoluteContentRoot,
	});

	const imports = [];
	const projects = [];
	const coverImports = new Map();

	for (const entry of localizedEntries) {
		const { slug, locale: lang, filePath: markdownPath } = entry;
		const rawMarkdown = readFileSync(markdownPath, "utf8");
		const { data, content } = parseProjectMarkdown(rawMarkdown, markdownPath);
		const coverPath = resolveCover(
			absoluteContentRoot,
			slug,
			data.cover,
			markdownPath,
		);
		let coverImportName;

		if (coverPath) {
			const relativeImportPath = toPosixPath(
				path.relative(generatedDirectory, coverPath),
			);
			const importPath = `${relativeImportPath}?url`;
			if (!coverImports.has(importPath)) {
				coverImportName = `projectCover${coverImports.size}`;
				coverImports.set(importPath, coverImportName);
				imports.push(
					`import ${coverImportName} from ${JSON.stringify(importPath)};`,
				);
			} else {
				coverImportName = coverImports.get(importPath);
			}
		}

		projects.push({
			...data,
			slug,
			lang,
			...(coverImportName ? { coverUrl: COVER_IMPORT_PLACEHOLDER } : {}),
			htmlContent: renderProjectMarkdown(content, markdownPath),
			__coverImportName: coverImportName,
		});
	}

	const projectSource = projects
		.map(({ __coverImportName, ...project }) =>
			serializeProject(project, __coverImportName),
		)
		.join(",\n");
	const source = [
		"/* This file is generated by scripts/commands/generate-project-content.mjs. Do not edit. */",
		'import type { ProjectItem } from "../features/projects/data/projects";',
		...imports,
		"",
		"export const generatedProjects: ProjectItem[] = [",
		projectSource,
		"];",
		"",
	].join("\n");

	const changed = writeGeneratedFile(absoluteGeneratedFile, source);

	return {
		changed,
		generatedFile: absoluteGeneratedFile,
		projectCount: projects.length,
		source,
	};
}
