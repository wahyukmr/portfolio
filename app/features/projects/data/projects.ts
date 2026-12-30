import { generatedProjects } from "~/generated/projects";

import type { SupportedLang } from "../../../lib/locale-config";
import type { ProjectSummary } from "./project-summary";

export type { ProjectSummary } from "./project-summary";

const allProjects: readonly ProjectSummary[] = generatedProjects;

function sortProjects(projects: ProjectSummary[]): ProjectSummary[] {
	return [...projects].sort(
		(a, b) =>
			Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title),
	);
}

export function getProjectsByLang(lang: SupportedLang): ProjectSummary[] {
	return sortProjects(allProjects.filter((project) => project.lang === lang));
}

export function getProjectSummaryBySlug(
	lang: SupportedLang,
	slug: string,
): ProjectSummary | undefined {
	return allProjects.find(
		(project) => project.lang === lang && project.slug === slug,
	);
}

export function getSelectedProjects(lang: SupportedLang): ProjectSummary[] {
	const projects = getProjectsByLang(lang);
	const featured = projects.find((project) => project.featured);
	const supporting = projects.find((project) => !project.featured);

	return [featured, supporting].filter((project): project is ProjectSummary =>
		Boolean(project),
	);
}
