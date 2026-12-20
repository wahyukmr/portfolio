import { ViewTransition } from "react";
import { Link, useParams } from "react-router";

import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import i18n, { fallbackLng, isSupportedLang, SITE_URL } from "~/lib/i18n";
import { getProjectBySlug } from "~/lib/projects";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/project-detail";

export function meta({ params }: Route.MetaArgs) {
	const activeLang = isSupportedLang(params.lang) ? params.lang : fallbackLng;
	const project = params.slug
		? getProjectBySlug(activeLang, params.slug)
		: undefined;

	if (!isSupportedLang(params.lang) || !project) {
		const t = i18n.getFixedT(activeLang);
		return [
			{ title: `${t("projects.notFoundTitle")} — wahyukmr` },
			{ name: "robots", content: "noindex, nofollow" },
		];
	}

	const tags = [
		{ title: `${project.title} — wahyukmr` },
		{ name: "robots", content: "index, follow" },
		{ name: "description", content: project.summary },
		{ property: "og:title", content: project.title },
		{ property: "og:description", content: project.summary },
		{
			name: "twitter:card",
			content:
				project.coverUrl && project.coverKind !== "illustration"
					? "summary_large_image"
					: "summary",
		},
		{ name: "twitter:title", content: project.title },
		{ name: "twitter:description", content: project.summary },
	];

	if (project.coverUrl && project.coverKind !== "illustration") {
		const socialImageUrl = new URL(project.coverUrl, SITE_URL).toString();
		tags.push(
			{ property: "og:image", content: socialImageUrl },
			{ property: "og:image:alt", content: project.coverAlt ?? "" },
			{ name: "twitter:image", content: socialImageUrl },
		);
	}

	return tags;
}

export default function ProjectDetailPage() {
	const { lang, slug } = useParams();
	const { t } = useLocaleTranslation();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;
	const project = slug ? getProjectBySlug(activeLang, slug) : undefined;

	if (!project) {
		return (
			<section className="mx-auto max-w-3xl space-y-4 py-16">
				<p className="font-mono text-sm font-semibold text-teal-700 dark:text-teal-300">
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
					className="inline-flex text-sm font-semibold text-teal-800 hover:underline dark:text-teal-300"
				>
					{t("projects.backToProjects")}
				</Link>
			</section>
		);
	}

	return (
		<article className="mx-auto max-w-3xl space-y-8 py-6 sm:py-10">
			<Link
				to={`/${activeLang}/projects`}
				className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
			>
				{t("projects.backToProjects")}
			</Link>

			<header className="space-y-4 border-b border-slate-200 pb-8 dark:border-slate-800">
				<p className="font-mono text-xs tracking-wider text-slate-500 uppercase dark:text-slate-400">
					{project.role} <span aria-hidden="true">/</span>{" "}
					{t(`projectStatus.${project.status}`)}
				</p>
				<h1 className="font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
					{project.title}
				</h1>
				<p className="text-lg text-slate-600 dark:text-slate-300">
					{project.summary}
				</p>
				<div className="max-w-2xl border-l-2 border-teal-700 pl-4 dark:border-teal-300">
					<p className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-slate-400">
						{t("projects.contributionLabel")}
					</p>
					<p className="mt-2 text-sm leading-7 text-slate-700 dark:text-slate-300">
						{project.contribution}
					</p>
				</div>

				<div className="flex flex-wrap gap-2 pt-2">
					{project.tags.map((tag) => (
						<span
							key={tag}
							className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
						>
							{tag}
						</span>
					))}
				</div>

				{(project.demoUrl || project.repoUrl) && (
					<div className="flex flex-wrap gap-3 pt-4">
						{project.demoUrl && (
							<a
								href={project.demoUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-600 dark:bg-teal-600 dark:hover:bg-teal-500"
							>
								{t("projects.liveDemo")} ↗
							</a>
						)}
						{project.repoUrl && (
							<a
								href={project.repoUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
							>
								{t("projects.sourceCode")} ↗
							</a>
						)}
					</div>
				)}
			</header>

			{project.coverUrl && (
				<figure className="space-y-2">
					<ViewTransition
						name={`project-cover-${project.slug}`}
						share="project-cover-share"
						default="none"
					>
						<img
							src={project.coverUrl}
							alt={project.coverAlt ?? ""}
							width={1376}
							height={768}
							decoding="async"
							className="h-auto w-full border border-slate-200 dark:border-slate-800"
						/>
					</ViewTransition>
					{project.coverKind && (
						<figcaption className="text-xs text-slate-500 dark:text-slate-400">
							{t(`projects.coverKind.${project.coverKind}`)}
						</figcaption>
					)}
				</figure>
			)}

			<RevealOnScroll>
				<div
					className="prose max-w-none prose-zinc dark:prose-invert prose-headings:font-bold prose-a:text-teal-800 dark:prose-a:text-teal-300"
					dangerouslySetInnerHTML={{ __html: project.htmlContent }}
				/>
			</RevealOnScroll>
		</article>
	);
}
