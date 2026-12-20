import { useParams } from "react-router";

import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import { ProjectCard } from "~/components/ui/ProjectCard";
import i18n, { fallbackLng, isSupportedLang } from "~/lib/i18n";
import { getProjectsByLang } from "~/lib/projects";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/projects";

export function meta({ params }: Route.MetaArgs) {
	const activeLang = isSupportedLang(params.lang) ? params.lang : fallbackLng;
	const t = i18n.getFixedT(activeLang);
	return [
		{ title: t("meta.projectsTitle") },
		{
			name: "robots",
			content: isSupportedLang(params.lang)
				? "index, follow"
				: "noindex, nofollow",
		},
		{ name: "description", content: t("meta.projectsDescription") },
		{ property: "og:title", content: t("meta.projectsTitle") },
		{ property: "og:description", content: t("meta.projectsDescription") },
		{ name: "twitter:card", content: "summary" },
		{ name: "twitter:title", content: t("meta.projectsTitle") },
		{ name: "twitter:description", content: t("meta.projectsDescription") },
	];
}

export default function ProjectsPage() {
	const { lang } = useParams();
	const { t } = useLocaleTranslation();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;
	const projects = getProjectsByLang(activeLang);

	return (
		<div className="space-y-10 py-6 sm:py-10">
			<header className="max-w-3xl space-y-5 border-b border-slate-200 pb-10 dark:border-slate-800">
				<p className="font-mono text-xs tracking-[0.2em] text-teal-700 uppercase dark:text-teal-300">
					{t("projects.sectionLabel")}
				</p>
				<h1 className="font-display text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
					{t("projects.allTitle")}
				</h1>
				<p className="max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
					{t("projects.allSubtitle")}
				</p>
			</header>

			{projects.length > 0 ? (
				<div className="grid gap-x-8 gap-y-12 md:grid-cols-2">
					{projects.map((project, index) => (
						<RevealOnScroll
							key={project.slug}
							delayMs={(index % 2) * 90}
							className="flex"
						>
							<ProjectCard project={project} lang={activeLang} />
						</RevealOnScroll>
					))}
				</div>
			) : (
				<p className="py-12 text-slate-600 dark:text-slate-300">
					{t("projects.empty")}
				</p>
			)}
		</div>
	);
}
