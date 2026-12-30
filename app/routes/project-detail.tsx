import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { ViewTransition } from "react";
import {
	Link,
	type ShouldRevalidateFunctionArgs,
	useParams,
} from "react-router";

import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import { getProjectsByLang } from "~/features/projects";
import {
	getProjectDetailBySlug,
	getProjectSocialCard,
} from "~/features/projects/detail";
import i18n from "~/lib/i18n";
import { DEFAULT_LANG, isSupportedLang } from "~/lib/locale-config";
import { createPageMetadata } from "~/lib/seo";
import { SITE_URL } from "~/lib/site-origin";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/project-detail";

/** Resolve long-form content at build time for each discovered prerender route. */
export function loader({ params }: Route.LoaderArgs) {
	if (!isSupportedLang(params.lang) || !params.slug) return null;
	return getProjectDetailBySlug(params.lang, params.slug) ?? null;
}

export function shouldRevalidate({
	currentParams,
	nextParams,
	defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
	if (
		currentParams.lang !== nextParams.lang ||
		currentParams.slug !== nextParams.slug
	) {
		return true;
	}

	return defaultShouldRevalidate;
}

export function meta({ params, loaderData }: Route.MetaArgs) {
	const activeLang = isSupportedLang(params.lang) ? params.lang : DEFAULT_LANG;
	const project = loaderData ?? undefined;

	if (!isSupportedLang(params.lang) || !project) {
		const t = i18n.getFixedT(activeLang, "projects");
		return [
			{ title: `${t("projects.notFoundTitle")} — wahyukmr` },
			{ name: "robots", content: "noindex, nofollow" },
		];
	}

	const socialCard = getProjectSocialCard(project.slug, activeLang);
	return createPageMetadata({
		title: `${project.title} — wahyukmr`,
		description: project.summary,
		siteUrl: SITE_URL,
		lang: activeLang,
		...(socialCard
			? {
					imagePath: socialCard.path,
					imageAlt: socialCard.alt,
					imageType: socialCard.type,
				}
			: {}),
	});
}

export default function ProjectDetailPage({
	loaderData,
}: Route.ComponentProps) {
	const { lang } = useParams();
	const { t } = useLocaleTranslation("projects");
	const activeLang = isSupportedLang(lang) ? lang : DEFAULT_LANG;
	const project = loaderData ?? undefined;

	if (!project) {
		return (
			<section className="mx-auto max-w-3xl space-y-4 py-16">
				<p className="font-mono text-sm font-semibold text-pink-700 dark:text-pink-300">
					404
				</p>
				<h1 className="font-display text-3xl font-semibold text-slate-950 dark:text-white">
					{t("projects.notFoundTitle")}
				</h1>
				<p className="text-slate-600 dark:text-slate-300">
					{t("projects.notFoundDesc")}
				</p>
				<Link
					to={`/${activeLang}/projects`}
					className="inline-flex items-center gap-2 text-sm font-semibold text-pink-800 hover:underline dark:text-pink-300"
				>
					<ArrowLeft size={16} aria-hidden="true" />
					{t("projects.backToProjects")}
				</Link>
			</section>
		);
	}

	const relatedProject = getProjectsByLang(activeLang).find(
		(candidate) => candidate.slug !== project.slug,
	);
	const coverCaption = project.coverKind
		? t(`projects.coverKind.${project.coverKind}`)
		: undefined;

	return (
		<article className="case-study">
			<nav
				aria-label={t("projects.caseStudyBreadcrumb")}
				className="case-study__breadcrumb"
			>
				<Link to={`/${activeLang}/projects`}>
					<ArrowLeft size={15} aria-hidden="true" />
					{t("projects.backToProjects")}
				</Link>
				<span aria-hidden="true">/</span>
				<span>{project.slug}</span>
			</nav>

			<header className="case-study__header">
				<div className="case-study__eyebrow">
					<span>
						{project.featured
							? t("projects.featuredLabel")
							: t("projects.supportingLabel")}
					</span>
					<span aria-hidden="true">/</span>
					<span>{t(`projectStatus.${project.status}`)}</span>
				</div>
				<h1>{project.title}</h1>
				<p className="case-study__summary">{project.summary}</p>
				<div className="case-study__header-meta">
					<span>{project.role}</span>
					<span className="case-study__meta-separator" aria-hidden="true" />
					<span>{t("projects.independentWorkLabel")}</span>
				</div>
			</header>

			<div className="case-study__layout">
				<aside
					className="case-study__sidebar"
					aria-label={t("projects.projectDetailsLabel")}
				>
					<section className="case-study__sidebar-block">
						<p className="case-study__micro-label">
							{t("projects.contributionLabel")}
						</p>
						<p className="case-study__contribution">{project.contribution}</p>
					</section>

					<section className="case-study__sidebar-block">
						<p className="case-study__micro-label">{t("projects.techStack")}</p>
						<ul className="case-study__stack">
							{project.tags.map((tag) => (
								<li key={tag}>{tag}</li>
							))}
						</ul>
					</section>

					{(project.demoUrl || project.repoUrl) && (
						<section className="case-study__sidebar-block">
							<p className="case-study__micro-label">
								{t("projects.projectLinks")}
							</p>
							<div className="case-study__outbound-links">
								{project.demoUrl && (
									<a
										href={project.demoUrl}
										target="_blank"
										rel="noopener noreferrer"
									>
										<span>{t("projects.liveDemo")}</span>
										<ExternalLink size={14} aria-hidden="true" />
									</a>
								)}
								{project.repoUrl && (
									<a
										href={project.repoUrl}
										target="_blank"
										rel="noopener noreferrer"
									>
										<span>{t("projects.sourceCode")}</span>
										<ExternalLink size={14} aria-hidden="true" />
									</a>
								)}
							</div>
						</section>
					)}
				</aside>

				<div className="case-study__main">
					{project.coverUrl && (
						<figure className="case-study__cover">
							<ViewTransition
								name={`project-cover-${project.slug}`}
								share="project-cover-share"
								default="none"
							>
								<img
									src={project.coverUrl}
									alt={project.coverAlt ?? ""}
									width={1600}
									height={900}
									fetchPriority="high"
									decoding="async"
									className="case-study__cover-image"
								/>
							</ViewTransition>
							{coverCaption && <figcaption>{coverCaption}</figcaption>}
						</figure>
					)}

					<RevealOnScroll>
						<div
							className="case-study__prose prose max-w-none prose-zinc dark:prose-invert prose-headings:font-bold prose-a:text-pink-800 dark:prose-a:text-pink-300"
							dangerouslySetInnerHTML={{ __html: project.htmlContent }}
						/>
					</RevealOnScroll>
				</div>
			</div>

			{relatedProject && (
				<RevealOnScroll>
					<footer className="case-study__related">
						<div>
							<p className="case-study__micro-label">
								{t("projects.continueExploring")}
							</p>
							<h2>{relatedProject.title}</h2>
							<p>{relatedProject.summary}</p>
						</div>
						<Link to={`/${activeLang}/projects/${relatedProject.slug}`}>
							{t("projects.readNextCase")}
							<ArrowUpRight size={17} aria-hidden="true" />
						</Link>
					</footer>
				</RevealOnScroll>
			)}
		</article>
	);
}
