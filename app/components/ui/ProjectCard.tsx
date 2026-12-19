import { ViewTransition } from "react";
import { Link } from "react-router";

import type { SupportedLang } from "~/lib/i18n";
import type { ProjectItem } from "~/lib/projects";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

interface ProjectCardProps {
	project: ProjectItem;
	lang: SupportedLang;
}

export function ProjectCard({ project, lang }: ProjectCardProps) {
	const { t } = useLocaleTranslation();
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

	return (
		<article
			className={
				"group dark:hover:border-teal-400border-slate-300 flex min-w-0 flex-col border-t-2 pt-4 transition-colors duration-300 hover:border-teal-600 dark:border-slate-700"
			}
		>
			<figure className="mb-5 space-y-2">
				{project.coverUrl ? (
					<Link
						to={detailUrl}
						aria-label={`${t("projects.viewDetail")}: ${project.title}`}
						aria-describedby={coverCaptionId}
						className="block overflow-hidden bg-slate-100 dark:bg-slate-900"
					>
						<ViewTransition
							name={`project-cover-${project.slug}`}
							share="project-cover-share"
							default="none"
						>
							<img
								src={project.coverUrl}
								alt=""
								width={1376}
								height={768}
								loading="lazy"
								decoding="async"
								className="project-card-cover-image aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none"
							/>
						</ViewTransition>
					</Link>
				) : (
					<div
						aria-hidden="true"
						className="relative flex aspect-video flex-col justify-between overflow-hidden border border-slate-200 bg-slate-100 p-6 dark:border-slate-800 dark:bg-slate-900"
					>
						<span className="font-mono text-xs tracking-widest text-teal-700 uppercase dark:text-teal-300">
							{project.tags[0] ?? project.status}
						</span>
						<span className="self-end font-display text-8xl leading-none font-semibold tracking-[-0.08em] text-slate-300 dark:text-slate-700">
							{project.title.trim().slice(0, 1).toUpperCase()}
						</span>
						<span className="font-mono text-[10px] tracking-[0.18em] text-slate-600 uppercase dark:text-slate-400">
							{t(`projectStatus.${project.status}`)}
						</span>
					</div>
				)}
				{coverCaption && (
					<figcaption
						id={coverCaptionId}
						className="text-xs leading-5 text-slate-600 dark:text-slate-400"
					>
						{coverCaption}
					</figcaption>
				)}
			</figure>

			<div className="flex flex-1 flex-col">
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-wider text-slate-500 uppercase dark:text-slate-400">
					<span>{projectPosition}</span>
					<span aria-hidden="true">/</span>
					<span>{t(`projectStatus.${project.status}`)}</span>
				</div>
				<p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
					{project.role}
				</p>
				<h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-950 group-hover:text-teal-800 dark:text-white dark:group-hover:text-teal-300">
					<Link to={detailUrl}>{project.title}</Link>
				</h2>
				<p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
					{project.summary}
				</p>
				<div className="mt-5 border-l-2 border-slate-200 pl-4 dark:border-slate-700">
					<p className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-slate-400">
						{t("projects.contributionLabel")}
					</p>
					<p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
						{project.contribution}
					</p>
				</div>
				<div className="mt-5 flex flex-wrap gap-x-3 gap-y-2 font-mono text-[11px] tracking-wide text-slate-500 uppercase dark:text-slate-400">
					{project.tags.map((tag) => (
						<span key={tag}>{tag}</span>
					))}
				</div>
				<Link
					to={detailUrl}
					className="mt-6 inline-flex w-fit border-b border-teal-700 pb-1 text-sm font-semibold text-teal-800 dark:text-teal-300"
				>
					{t("projects.viewDetail")}
					<span
						aria-hidden="true"
						className="ml-2 inline-block transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
					>
						↗
					</span>
				</Link>
			</div>
		</article>
	);
}
