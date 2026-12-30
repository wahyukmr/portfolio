import { ArrowUpRight } from "lucide-react";
import { ViewTransition } from "react";
import { Link } from "react-router";

import type { SupportedLang } from "~/lib/locale-config";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { ProjectSummary } from "../data/project-summary";

interface ProjectCardProps {
	project: ProjectSummary;
	lang: SupportedLang;
	index?: number;
}

export function ProjectCard({ project, lang, index }: ProjectCardProps) {
	const { t } = useLocaleTranslation("projects");
	const detailUrl = `/${lang}/projects/${project.slug}`;
	const projectPosition = project.featured
		? t("projects.featuredLabel")
		: t("projects.supportingLabel");
	const coverCaption =
		project.coverKind && project.coverKind !== "screenshot"
			? t(`projects.coverKind.${project.coverKind}`)
			: undefined;
	const coverCaptionId = coverCaption
		? `project-cover-caption-${project.slug}`
		: undefined;
	const visibleTags = project.tags.slice(0, 5);
	const remainingTagCount = Math.max(
		0,
		project.tags.length - visibleTags.length,
	);

	return (
		<article
			className={`project-card ${project.featured ? "project-card--featured" : ""}`}
		>
			<figure className="project-card__media" aria-describedby={coverCaptionId}>
				{project.coverUrl ? (
					<Link to={detailUrl} className="project-card__cover-link">
						<span className="sr-only">
							{`${t("projects.viewDetail")}: ${project.title}`}
						</span>
						<ViewTransition
							name={`project-cover-${project.slug}`}
							share="project-cover-share"
							default="none"
						>
							<img
								src={project.coverUrl}
								alt=""
								width={1600}
								height={900}
								loading={project.featured ? "eager" : "lazy"}
								fetchPriority={project.featured ? "high" : "auto"}
								decoding="async"
								className="project-card__cover-image"
							/>
						</ViewTransition>
						<span className="project-card__media-index" aria-hidden="true">
							{String((index ?? 0) + 1).padStart(2, "0")}
						</span>
						<span className="project-card__media-arrow" aria-hidden="true">
							<ArrowUpRight size={18} strokeWidth={1.8} />
						</span>
					</Link>
				) : (
					<div className="project-card__placeholder" aria-hidden="true">
						<span className="project-card__placeholder-grid" />
						<span className="project-card__placeholder-label">
							{project.tags[0] ?? project.status}
						</span>
						<span className="project-card__placeholder-mark">
							{project.title.trim().slice(0, 1).toUpperCase()}
						</span>
						<span className="project-card__placeholder-status">
							{t(`projectStatus.${project.status}`)}
						</span>
					</div>
				)}
				{coverCaption && (
					<figcaption id={coverCaptionId} className="project-card__caption">
						{coverCaption}
					</figcaption>
				)}
			</figure>

			<div className="project-card__body">
				<div className="project-card__eyebrow">
					<span>{projectPosition}</span>
					<span aria-hidden="true">/</span>
					<span>{t(`projectStatus.${project.status}`)}</span>
				</div>

				<div className="project-card__heading-group">
					<p className="project-card__role">{project.role}</p>
					<h2 className="project-card__title">
						<Link to={detailUrl}>{project.title}</Link>
					</h2>
					<p className="project-card__summary">{project.summary}</p>
				</div>

				<div className="project-card__contribution">
					<p className="project-card__micro-label">
						{t("projects.contributionLabel")}
					</p>
					<p>{project.contribution}</p>
				</div>

				<div className="project-card__footer">
					<div
						className="project-card__tags"
						aria-label={t("projects.techStack")}
					>
						{visibleTags.map((tag) => (
							<span key={tag}>{tag}</span>
						))}
						{remainingTagCount > 0 && (
							<span className="project-card__tag-overflow">
								+{remainingTagCount}
							</span>
						)}
					</div>
					<Link to={detailUrl} className="project-card__read-link">
						{t("projects.viewDetail")}
						<ArrowUpRight size={16} aria-hidden="true" />
					</Link>
				</div>
			</div>
		</article>
	);
}
