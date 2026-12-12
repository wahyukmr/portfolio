import {
	parseProjectMarkdown,
	type ProjectFrontmatter,
	renderProjectMarkdown,
} from "./project-content";
import type { SupportedLang } from "./site-config";

export type { ProjectFrontmatter } from "./project-content";

export interface ProjectItem extends ProjectFrontmatter {
	slug: string;
	lang: SupportedLang;
	coverUrl?: string;
	htmlContent: string;
}

const rawMarkdownFiles = import.meta.glob<string>("~/content/projects/*/*.md", {
	query: "?raw",
	import: "default",
	eager: true,
});

const projectImages = import.meta.glob<string>(
	"~/content/projects/*/*.{png,jpg,jpeg,webp,avif}",
	{
		query: "?url",
		import: "default",
		eager: true,
	},
);

function resolveProjectImage(
	slug: string,
	relativePath?: string,
): string | undefined {
	if (!relativePath) return undefined;

	const cleanName = relativePath.replace(/^\.\//, "");
	if (
		cleanName.startsWith("/") ||
		cleanName.includes("\\") ||
		cleanName.split("/").some((segment) => segment === ".." || !segment)
	) {
		return undefined;
	}

	const entry = Object.entries(projectImages).find(([imagePath]) =>
		imagePath.endsWith(`/projects/${slug}/${cleanName}`),
	);

	return entry?.[1];
}

const allProjects: ProjectItem[] = Object.entries(rawMarkdownFiles).map(
	([filePath, rawContent]) => {
		const segments = filePath.split("/");
		const fileName = segments.at(-1) ?? "";
		const slug = segments.at(-2) ?? "";
		const lang = fileName.replace(/\.md$/, "");

		if (!slug || (lang !== "id" && lang !== "en")) {
			throw new Error(`Invalid project content path: ${filePath}`);
		}

		if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
			throw new Error(`Invalid project slug "${slug}" in ${filePath}`);
		}

		const { data, content } = parseProjectMarkdown(rawContent, filePath);
		const coverUrl = resolveProjectImage(slug, data.cover);
		if (data.cover && !coverUrl) {
			throw new Error(
				`Project cover not found or invalid: ${filePath} (${data.cover})`,
			);
		}

		return {
			...data,
			slug,
			lang,
			coverUrl,
			htmlContent: renderProjectMarkdown(content, filePath),
		};
	},
);

export function getProjectsByLang(lang: SupportedLang): ProjectItem[] {
	return allProjects
		.filter((project) => project.lang === lang)
		.sort(
			(a, b) =>
				Number(b.featured) - Number(a.featured) ||
				a.title.localeCompare(b.title),
		);
}

export function getProjectBySlug(
	lang: SupportedLang,
	slug: string,
): ProjectItem | undefined {
	return allProjects.find(
		(project) => project.lang === lang && project.slug === slug,
	);
}

export function getSelectedProjects(lang: SupportedLang): ProjectItem[] {
	const projects = getProjectsByLang(lang);
	const featured = projects.find((project) => project.featured);
	const supporting = projects.find((project) => !project.featured);

	return [featured, supporting].filter((project): project is ProjectItem =>
		Boolean(project),
	);
}
