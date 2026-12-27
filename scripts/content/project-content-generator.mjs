import {
	existsSync,
	lstatSync,
	mkdirSync,
	readdirSync,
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
} from "../../app/lib/project-content.ts";
import { SUPPORTED_LANGS } from "../../app/lib/site-config.ts";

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
const PROJECT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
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
 * Paths can be overridden to run the same generator against isolated fixtures.
 */
export function generateProjectContent({
	root = PROJECT_ROOT,
	contentRoot = path.join(root, "app", "content", "projects"),
	generatedFile = path.join(root, "app", "generated", "projects.ts"),
} = {}) {
	const absoluteContentRoot = path.resolve(contentRoot);
	const absoluteGeneratedFile = path.resolve(generatedFile);
	const generatedDirectory = path.dirname(absoluteGeneratedFile);

	if (!existsSync(absoluteContentRoot)) {
		throw new Error(
			`Project content directory not found: ${absoluteContentRoot}`,
		);
	}

	const contentRootStats = lstatSync(absoluteContentRoot);
	if (!contentRootStats.isDirectory() || contentRootStats.isSymbolicLink()) {
		throw new Error(
			`Project content root must be a real directory: ${absoluteContentRoot}`,
		);
	}

	const contentEntries = readdirSync(absoluteContentRoot, {
		withFileTypes: true,
	});
	const linkedProjectDirectories = contentEntries.filter((entry) =>
		entry.isSymbolicLink(),
	);
	if (linkedProjectDirectories.length > 0) {
		throw new Error(
			"Project content directories must not be symbolic links: " +
				linkedProjectDirectories.map((entry) => entry.name).join(", "),
		);
	}

	const projectDirectories = contentEntries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();

	if (projectDirectories.length === 0) {
		throw new Error("No project content directories were found.");
	}

	const imports = [];
	const projects = [];
	const coverImports = new Map();

	for (const slug of projectDirectories) {
		if (!PROJECT_SLUG_PATTERN.test(slug)) {
			throw new Error(`Invalid project directory name: ${slug}`);
		}

		const projectDirectory = path.join(absoluteContentRoot, slug);
		const markdownEntries = readdirSync(projectDirectory, {
			withFileTypes: true,
		}).filter((entry) => path.extname(entry.name).toLowerCase() === ".md");
		const linkedMarkdownFiles = markdownEntries.filter(
			(entry) =>
				entry.isSymbolicLink() &&
				!SUPPORTED_LANGS.some((lang) => entry.name === `${lang}.md`),
		);
		if (linkedMarkdownFiles.length > 0) {
			throw new Error(
				`Project Markdown files must not be symbolic links in ${slug}: ` +
					linkedMarkdownFiles.map((entry) => entry.name).join(", "),
			);
		}
		const nonFileMarkdownEntries = markdownEntries.filter(
			(entry) => !entry.isFile() && !entry.isSymbolicLink(),
		);
		if (nonFileMarkdownEntries.length > 0) {
			throw new Error(
				`Project Markdown entries must be regular files in ${slug}: ` +
					nonFileMarkdownEntries.map((entry) => entry.name).join(", "),
			);
		}
		const markdownFiles = markdownEntries
			.filter((entry) => entry.isFile())
			.map((entry) => entry.name);
		const unsupportedMarkdown = markdownFiles.filter(
			(fileName) => !SUPPORTED_LANGS.some((lang) => fileName === `${lang}.md`),
		);

		if (unsupportedMarkdown.length > 0) {
			throw new Error(
				`Unsupported project language file(s) in ${slug}: ` +
					unsupportedMarkdown.join(", "),
			);
		}

		for (const lang of SUPPORTED_LANGS) {
			const markdownPath = path.join(projectDirectory, `${lang}.md`);
			let markdownStats;
			try {
				markdownStats = lstatSync(markdownPath);
			} catch (error) {
				if (error?.code === "ENOENT") {
					throw new Error(`Missing ${lang}.md for project ${slug}.`);
				}
				throw error;
			}
			if (!markdownStats.isFile()) {
				throw new Error(
					`Project Markdown must be a regular file (symlinks are not allowed): ${markdownPath}`,
				);
			}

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
	}

	const projectSource = projects
		.map(({ __coverImportName, ...project }) =>
			serializeProject(project, __coverImportName),
		)
		.join(",\n");
	const source = [
		"/* This file is generated by scripts/commands/generate-project-content.mjs. Do not edit. */",
		'import type { ProjectItem } from "../lib/projects";',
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
