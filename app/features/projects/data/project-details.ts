import { generatedProjectBodies } from "~/generated/project-bodies";

import type { SupportedLang } from "../../../lib/locale-config";
import { getProjectSummaryBySlug, type ProjectSummary } from "./projects";

export interface ProjectDetail extends ProjectSummary {
	readonly htmlContent: string;
}

const projectBodies = new Map(
	generatedProjectBodies.map(
		(project) =>
			[`${project.lang}:${project.slug}`, project.htmlContent] as const,
	),
);

/** Load the article body only from routes that need the complete case study. */
export function getProjectDetailBySlug(
	lang: SupportedLang,
	slug: string,
): ProjectDetail | undefined {
	const summary = getProjectSummaryBySlug(lang, slug);
	const htmlContent = projectBodies.get(`${lang}:${slug}`);

	if (!summary || htmlContent === undefined) return undefined;

	return { ...summary, htmlContent };
}
