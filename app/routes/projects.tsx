import { useParams } from "react-router";

import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import { getProjectsByLang, ProjectCard } from "~/features/projects";
import i18n from "~/lib/i18n";
import { DEFAULT_LANG, isSupportedLang } from "~/lib/locale-config";
import { createPageMetadata } from "~/lib/seo";
import { SITE_URL } from "~/lib/site-origin";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/projects";

export function meta({ params }: Route.MetaArgs) {
	const activeLang = isSupportedLang(params.lang) ? params.lang : DEFAULT_LANG;
	const t = i18n.getFixedT(activeLang, "projects");
	return createPageMetadata({
		title: t("meta.title"),
		description: t("meta.description"),
		siteUrl: SITE_URL,
		lang: activeLang,
		robots: isSupportedLang(params.lang)
			? "index, follow"
			: "noindex, nofollow",
	});
}

export default function ProjectsPage() {
	const { lang } = useParams();
	const { t } = useLocaleTranslation("projects");
	const activeLang = isSupportedLang(lang) ? lang : DEFAULT_LANG;
	const projects = getProjectsByLang(activeLang);
	const featuredCount = projects.filter((project) => project.featured).length;

	return (
		<div className="projects-page">
			<header className="projects-page__header">
				<div className="projects-page__heading">
					<p className="projects-page__eyebrow">
						<span aria-hidden="true" />
						{t("projects.sectionLabel")}
					</p>
					<h1>{t("projects.allTitle")}</h1>
					<p className="projects-page__intro">{t("projects.allSubtitle")}</p>
				</div>
				<div
					className="projects-page__index"
					aria-label={t("projects.projectCount", { count: projects.length })}
				>
					<span>{String(projects.length).padStart(2, "0")}</span>
					<span>{t("projects.projectCountLabel")}</span>
				</div>
			</header>

			{projects.length > 0 ? (
				<section aria-label={t("projects.allTitle")} className="projects-grid">
					{projects.map((project, index) => (
						<RevealOnScroll
							key={project.slug}
							delayMs={(index % 2) * 90}
							className={project.featured ? "projects-grid__featured" : ""}
						>
							<ProjectCard project={project} lang={activeLang} index={index} />
						</RevealOnScroll>
					))}
				</section>
			) : (
				<p className="projects-page__empty">{t("projects.empty")}</p>
			)}

			<RevealOnScroll>
				<div className="projects-page__footnote">
					<span>{t("projects.featuredCount", { count: featuredCount })}</span>
					<span>{t("projects.scopeNote")}</span>
				</div>
			</RevealOnScroll>
		</div>
	);
}
