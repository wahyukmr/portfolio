import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { ViewTransition } from "react";
import {
	Link,
	type ShouldRevalidateFunctionArgs,
	useParams,
} from "react-router";

import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import {
	getProjectsByLang,
	getProjectSummaryBySlug,
} from "~/features/projects";
import {
	getProjectDetailBySlug,
	getProjectSocialCard,
} from "~/features/projects/detail";
import { DEFAULT_LANG, isSupportedLang } from "~/lib/locale-config";
import { createPageMetadata } from "~/lib/seo";
import { SITE_URL } from "~/lib/site-origin";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/project-detail";

function resolveProjectParams(
	lang: string | undefined,
	slug: string | undefined,
) {
	if (!isSupportedLang(lang) || !slug || !getProjectSummaryBySlug(lang, slug)) {
		throw new Response("Project not found.", { status: 404 });
	}

	return { lang, slug };
}

/** Resolve long-form content at build time for each discovered prerender route. */
export function loader({ params }: Route.LoaderArgs) {
	const { lang, slug } = resolveProjectParams(params.lang, params.slug);
	const project = getProjectDetailBySlug(lang, slug);

	if (!project) {
		throw new Response("Project not found.", { status: 404 });
	}

	return project;
}

/** Validate client navigations, then reuse the prerendered route data payload. */
export async function clientLoader({
	params,
	serverLoader,
}: Route.ClientLoaderArgs) {
	resolveProjectParams(params.lang, params.slug);
	return serverLoader();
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
	if (!isSupportedLang(params.lang) || !loaderData) return [];

	const socialCard = getProjectSocialCard(loaderData.slug, params.lang);
	return createPageMetadata({
		title: `${loaderData.title} — wahyukmr`,
		description: loaderData.summary,
		siteUrl: SITE_URL,
		lang: params.lang,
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
	const project = loaderData;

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
