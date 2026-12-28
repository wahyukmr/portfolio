import { existsSync, lstatSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * @typedef {object} ContentCollection
 * @property {string} id
 * @property {string} label
 * @property {string} sourceDirectory
 * @property {string} indexRoutePath
 * @property {string} routePath
 * @property {readonly string[]} locales
 * @property {RegExp} slugPattern
 * @property {Readonly<Record<string, string>>} routeParams
 */

/**
 * @typedef {object} LocalizedContentEntry
 * @property {string} collectionId
 * @property {string} contentDirectory
 * @property {string} filePath
 * @property {string} locale
 * @property {string} slug
 */

function displayLabel(label) {
	return label.charAt(0).toUpperCase() + label.slice(1);
}

function isWithinDirectory(parentPath, candidatePath) {
	const relativePath = path.relative(parentPath, candidatePath);
	return (
		relativePath !== "" &&
		relativePath !== ".." &&
		!relativePath.startsWith(`..${path.sep}`) &&
		!path.isAbsolute(relativePath)
	);
}

/**
 * Discover and validate the localized Markdown files for one collection.
 * The helper validates filesystem shape and locale completeness; collection
 * frontmatter remains the responsibility of the owning feature compiler.
 * @param {{root?: string, collection: ContentCollection, contentRoot?: string}} options
 * @returns {LocalizedContentEntry[]}
 */
export function discoverLocalizedContentEntries({
	root = process.cwd(),
	collection,
	contentRoot,
} = {}) {
	if (
		!collection?.id ||
		!collection?.label ||
		!collection?.sourceDirectory ||
		!Array.isArray(collection?.locales) ||
		collection.locales.length === 0 ||
		!(collection?.slugPattern instanceof RegExp)
	) {
		throw new Error("A valid content collection descriptor is required.");
	}

	const absoluteContentRoot = path.resolve(
		contentRoot ?? path.join(root, collection.sourceDirectory),
	);
	if (!existsSync(absoluteContentRoot)) {
		throw new Error(
			`${displayLabel(collection.label)} content directory not found: ${absoluteContentRoot}`,
		);
	}

	const contentRootStats = lstatSync(absoluteContentRoot);
	if (!contentRootStats.isDirectory() || contentRootStats.isSymbolicLink()) {
		throw new Error(
			`${displayLabel(collection.label)} content root must be a real directory: ${absoluteContentRoot}`,
		);
	}

	const contentEntries = readdirSync(absoluteContentRoot, {
		withFileTypes: true,
	});
	const linkedDirectories = contentEntries.filter((entry) =>
		entry.isSymbolicLink(),
	);
	if (linkedDirectories.length > 0) {
		throw new Error(
			`${displayLabel(collection.label)} content directories must not be symbolic links: ` +
				linkedDirectories.map((entry) => entry.name).join(", "),
		);
	}

	const directories = contentEntries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort((a, b) => a.localeCompare(b));

	if (directories.length === 0) {
		throw new Error(`No ${collection.label} content directories were found.`);
	}

	const slugPattern = new RegExp(
		collection.slugPattern.source,
		collection.slugPattern.flags.replaceAll("g", ""),
	);
	const entries = [];
	const titleLabel = displayLabel(collection.label);

	for (const slug of directories) {
		if (!slugPattern.test(slug)) {
			throw new Error(`Invalid ${collection.label} directory name: ${slug}`);
		}

		const contentDirectory = path.join(absoluteContentRoot, slug);
		if (!isWithinDirectory(absoluteContentRoot, contentDirectory)) {
			throw new Error(
				`${titleLabel} content directory escapes its collection root: ${slug}`,
			);
		}

		const markdownEntries = readdirSync(contentDirectory, {
			withFileTypes: true,
		}).filter((entry) => path.extname(entry.name).toLowerCase() === ".md");
		const linkedUnsupportedMarkdown = markdownEntries.filter(
			(entry) =>
				entry.isSymbolicLink() &&
				!collection.locales.some((locale) => entry.name === `${locale}.md`),
		);
		if (linkedUnsupportedMarkdown.length > 0) {
			throw new Error(
				`${titleLabel} Markdown files must not be symbolic links in ${slug}: ` +
					linkedUnsupportedMarkdown.map((entry) => entry.name).join(", "),
			);
		}

		const nonFileMarkdownEntries = markdownEntries.filter(
			(entry) => !entry.isFile() && !entry.isSymbolicLink(),
		);
		if (nonFileMarkdownEntries.length > 0) {
			throw new Error(
				`${titleLabel} Markdown entries must be regular files in ${slug}: ` +
					nonFileMarkdownEntries.map((entry) => entry.name).join(", "),
			);
		}

		const unsupportedMarkdown = markdownEntries
			.map((entry) => entry.name)
			.filter(
				(fileName) =>
					!collection.locales.some((locale) => fileName === `${locale}.md`),
			);
		if (unsupportedMarkdown.length > 0) {
			throw new Error(
				`Unsupported ${collection.label} language file(s) in ${slug}: ` +
					unsupportedMarkdown.join(", "),
			);
		}

		for (const locale of collection.locales) {
			const filePath = path.join(contentDirectory, `${locale}.md`);
			let fileStats;
			try {
				fileStats = lstatSync(filePath);
			} catch (error) {
				if (error?.code === "ENOENT") {
					throw new Error(
						`Missing ${locale}.md for ${collection.label} ${slug}.`,
					);
				}
				throw error;
			}

			if (!fileStats.isFile() || fileStats.isSymbolicLink()) {
				throw new Error(
					`${titleLabel} Markdown must be a regular file (symlinks are not allowed): ${filePath}`,
				);
			}

			entries.push({
				collectionId: collection.id,
				contentDirectory,
				filePath,
				locale,
				slug,
			});
		}
	}

	return entries;
}

/**
 * Expand discovered localized entries into their registered route paths.
 * @param {{
 *   collection: Pick<ContentCollection, "id" | "routePath" | "routeParams">,
 *   entries?: readonly LocalizedContentEntry[]
 * }} options
 * @returns {string[]}
 */
export function expandLocalizedCollectionPaths({ collection, entries } = {}) {
	if (!collection?.routePath || !collection?.routeParams) {
		throw new Error("The content collection has no localized route mapping.");
	}

	const parameters = [
		...collection.routePath.matchAll(/:([A-Za-z0-9_]+)/g),
	].map((match) => match[1]);
	if (parameters.length === 0) {
		throw new Error(
			`Content collection route must contain parameters: ${collection.routePath}`,
		);
	}

	const paths = new Set();
	for (const entry of entries ?? []) {
		let routePath = collection.routePath;
		for (const parameter of parameters) {
			const entryField = collection.routeParams[parameter];
			const value = entryField ? entry[entryField] : undefined;
			if (typeof value !== "string" || value.length === 0) {
				throw new Error(
					`Content collection "${collection.id}" cannot resolve route parameter ":${parameter}" for ${entry.slug ?? "an entry"}.`,
				);
			}
			routePath = routePath.replace(`:${parameter}`, value);
		}
		paths.add(routePath);
	}

	return [...paths].sort((a, b) => a.localeCompare(b));
}
