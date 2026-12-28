import { Link, useParams } from "react-router";

import { PortfolioStructuredData } from "~/components/shared/PortfolioStructuredData";
import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import { HeroVisual } from "~/components/three/HeroVisual";
import { ProjectCard } from "~/features/projects/components/ProjectCard";
import { getSelectedProjects } from "~/features/projects/data/projects";
import i18n, { fallbackLng, isSupportedLang, SITE_URL } from "~/lib/i18n";
import { createPageMetadata } from "~/lib/seo";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/home";

const capabilityItems = [
	{ key: "interfaces", slug: "cooknify" },
	{ key: "data", slug: "ecommerce-analytics-dashboard" },
	{ key: "browser", slug: "ecommerce-analytics-dashboard" },
	{ key: "quality", slug: "ecommerce-analytics-dashboard" },
] as const;

export function meta({ params }: Route.MetaArgs) {
	const activeLang = isSupportedLang(params.lang) ? params.lang : fallbackLng;
	const t = i18n.getFixedT(activeLang);
	return createPageMetadata({
		title: t("meta.homeTitle"),
		description: t("meta.homeDescription"),
		siteUrl: SITE_URL,
		lang: activeLang,
		robots: isSupportedLang(params.lang)
			? "index, follow"
			: "noindex, nofollow",
	});
}

export default function HomePage() {
	const { lang } = useParams();
	const { t } = useLocaleTranslation();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;
	const selectedProjects = getSelectedProjects(activeLang);

	return (
		<div className="space-y-24 sm:space-y-32">
			<PortfolioStructuredData />
			<section className="nexus-hero">
				<div aria-hidden="true" className="nexus-hero__grid" />
				<div
					aria-hidden="true"
					className="nexus-hero__ambient nexus-hero__ambient--one"
				/>
				<div
					aria-hidden="true"
					className="nexus-hero__ambient nexus-hero__ambient--two"
				/>

				<div className="nexus-hero__topline">
					<span className="nexus-hero__brandline">
						<span className="nexus-hero__signal-dot" />
						{t("hero.eyebrow")}
					</span>
					<span className="nexus-hero__index">{t("hero.signalCode")}</span>
				</div>

				<div className="nexus-hero__body">
					<div className="nexus-hero__copy">
						<p className="nexus-hero__overline">
							<span>{t("hero.kicker")}</span>
							<span className="nexus-hero__overline-rule" />
						</p>
						<h1 className="nexus-hero__title">
							<span>{t("hero.titleLead")}</span>
							<span className="nexus-hero__title-accent">
								{t("hero.titleAccent")}
							</span>
						</h1>
						<p className="nexus-hero__subtitle">{t("hero.subtitle")}</p>

						<div className="nexus-hero__actions">
							<Link
								to={`/${activeLang}/projects`}
								className="nexus-hero__primary-action"
							>
								{t("hero.projectsLink")}
								<span aria-hidden="true">↗</span>
							</Link>
							<Link
								to={`/${activeLang}/about`}
								className="nexus-hero__secondary-action"
							>
								{t("hero.aboutLink")}
							</Link>
						</div>

						<div
							className="nexus-hero__capabilities"
							role="group"
							aria-label={t("hero.capabilitiesLabel")}
						>
							<span>{t("hero.capabilityOne")}</span>
							<span>{t("hero.capabilityTwo")}</span>
							<span>{t("hero.capabilityThree")}</span>
						</div>
					</div>

					<div className="nexus-hero__visual-column">
						<div className="nexus-hero__visual-heading" aria-hidden="true">
							<span>{t("hero.visualLabel")}</span>
							<span>SYS / 001</span>
						</div>
						<div className="nexus-hero__visual-stage" aria-hidden="true">
							<HeroVisual />
							<div
								aria-hidden="true"
								className="nexus-hero__coordinate nexus-hero__coordinate--top"
							>
								<span>NX-01</span>
								<span>OPERATOR FIELD</span>
							</div>
							<div
								aria-hidden="true"
								className="nexus-hero__coordinate nexus-hero__coordinate--bottom"
							>
								<span>ROSE SIGNAL</span>
								<span>CONNECTED / ACTIVE</span>
							</div>
							<div
								aria-hidden="true"
								className="nexus-hero__crosshair nexus-hero__crosshair--one"
							/>
							<div
								aria-hidden="true"
								className="nexus-hero__crosshair nexus-hero__crosshair--two"
							/>
						</div>
						<div className="nexus-hero__visual-footer">
							<span>{t("hero.visualCaption")}</span>
							<span aria-hidden="true">✳</span>
						</div>
						{__HAS_OPERATOR_GLB__ ? (
							<p className="nexus-hero__model-credit">
								<a
									href="https://sketchfab.com/3d-models/sci-fi-cyborg-character-91f2c3da0a0648b7b371b4d9ff584e9f"
									target="_blank"
									rel="noopener noreferrer"
								>
									Sci-Fi Cyborg Character — HypJo
								</a>
								{" · adapted · "}
								<a
									href="https://creativecommons.org/licenses/by/4.0/"
									target="_blank"
									rel="noopener noreferrer"
								>
									CC BY 4.0
								</a>
							</p>
						) : null}
					</div>
				</div>

				<div className="nexus-hero__bottomline">
					<span>{t("hero.principle")}</span>
					<span className="nexus-hero__scroll-cue">
						{t("hero.scrollCue")} <span aria-hidden="true">↓</span>
					</span>
				</div>
			</section>

			<section className="space-y-8">
				<RevealOnScroll>
					<div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
						<div>
							<p className="font-mono text-xs tracking-widest text-slate-600 uppercase dark:text-slate-400">
								01 / {t("projects.sectionLabel")}
							</p>
							<h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
								{t("projects.featuredTitle")}
							</h2>
							<p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
								{t("projects.featuredSubtitle")}
							</p>
						</div>
						<Link
							to={`/${activeLang}/projects`}
							className="group inline-flex items-center gap-1 text-sm font-semibold text-pink-800 hover:underline dark:text-pink-300"
						>
							{t("projects.viewAll")}
							<span
								aria-hidden="true"
								className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
							>
								↗
							</span>
						</Link>
					</div>
				</RevealOnScroll>
				<div className="home-projects-grid">
					{selectedProjects.map((project, index) => (
						<RevealOnScroll
							key={project.slug}
							delayMs={index * 90}
							className={project.featured ? "home-projects-grid__featured" : ""}
						>
							<ProjectCard project={project} lang={activeLang} index={index} />
						</RevealOnScroll>
					))}
				</div>
			</section>

			<section className="space-y-8 border-y border-slate-200 py-12 md:py-16 dark:border-slate-800">
				<RevealOnScroll>
					<header className="max-w-3xl space-y-4">
						<p className="font-mono text-xs tracking-widest text-slate-600 uppercase dark:text-slate-400">
							02 / {t("capabilities.label")}
						</p>
						<h2 className="font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
							{t("capabilities.title")}
						</h2>
						<p className="max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300">
							{t("capabilities.intro")}
						</p>
					</header>
				</RevealOnScroll>
				<div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
					{capabilityItems.map(({ key, slug }, index) => (
						<RevealOnScroll key={key} delayMs={index * 70}>
							<article className="border-t border-slate-200 pt-4 dark:border-slate-800">
								<p className="font-mono text-xs text-pink-700 dark:text-pink-300">
									0{index + 1}
								</p>
								<h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
									{t(`capabilities.items.${key}.title`)}
								</h3>
								<p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
									{t(`capabilities.items.${key}.description`)}
								</p>
								<Link
									to={`/${activeLang}/projects/${slug}`}
									className="group mt-4 inline-flex items-center gap-1 text-sm font-semibold text-pink-800 hover:underline dark:text-pink-300"
								>
									{t("capabilities.evidenceLink")}
									<span
										aria-hidden="true"
										className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
									>
										↗
									</span>
								</Link>
							</article>
						</RevealOnScroll>
					))}
				</div>
			</section>

			<RevealOnScroll>
				<section className="grid gap-8 md:grid-cols-[0.7fr_1.3fr]">
					<p className="font-mono text-xs tracking-widest text-slate-600 uppercase dark:text-slate-400">
						03 / {t("philosophy.label")}
					</p>
					<div className="space-y-5">
						<h2 className="max-w-2xl font-display text-3xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
							{t("philosophy.title")}
						</h2>
						<p className="max-w-2xl text-base leading-8 text-slate-600 dark:text-slate-300">
							{t("philosophy.body")}
						</p>
						<Link
							to={`/${activeLang}/about`}
							className="group inline-flex items-center gap-1 border-b border-pink-700 pb-1 text-sm font-semibold text-pink-800 dark:text-pink-300"
						>
							{t("philosophy.link")}
							<span
								aria-hidden="true"
								className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
							>
								↗
							</span>
						</Link>
					</div>
				</section>
			</RevealOnScroll>
		</div>
	);
}
