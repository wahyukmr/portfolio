import { generatedProjects } from "~/generated/projects";

import type { SupportedLang } from "../../../lib/site-config";
import type { ProjectFrontmatter } from "../content/project-content";

export type { ProjectFrontmatter } from "../content/project-content";

export interface ProjectItem extends ProjectFrontmatter {
	slug: string;
	lang: SupportedLang;
	coverUrl?: string;
	htmlContent: string;
}

const allProjects: ProjectItem[] = generatedProjects;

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
