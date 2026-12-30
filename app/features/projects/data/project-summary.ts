import type { SupportedLang } from "../../../lib/locale-config";
import type { ProjectFrontmatter } from "../content/project-content";

/**
 * Immutable listing read model. The source-only relative `cover` path and the
 * rendered article body are deliberately excluded from runtime summaries.
 */
export interface ProjectSummary extends Readonly<
	Omit<ProjectFrontmatter, "cover" | "tags">
> {
	readonly tags: readonly string[];
	readonly slug: string;
	readonly lang: SupportedLang;
	readonly coverUrl?: string;
}
