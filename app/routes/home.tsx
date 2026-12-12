import { Link, useParams } from "react-router";

import { HeroVisual } from "~/components/three/HeroVisual";
import { ProjectCard } from "~/components/ui/ProjectCard";
import i18n, { fallbackLng, isSupportedLang } from "~/lib/i18n";
import { getSelectedProjects } from "~/lib/projects";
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
	return [
		{ title: t("meta.homeTitle") },
		{
			name: "robots",
			content: isSupportedLang(params.lang)
				? "index, follow"
				: "noindex, nofollow",
		},
		{ name: "description", content: t("meta.homeDescription") },
		{ property: "og:title", content: t("meta.homeTitle") },
		{ property: "og:description", content: t("meta.homeDescription") },
		{ name: "twitter:card", content: "summary" },
		{ name: "twitter:title", content: t("meta.homeTitle") },
		{ name: "twitter:description", content: t("meta.homeDescription") },
	];
}

export default function HomePage() {
	const { lang } = useParams();
	const { t } = useLocaleTranslation();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;
	const selectedProjects = getSelectedProjects(activeLang);

	return (
		<div className="space-y-24 sm:space-y-32">
			<section className="grid gap-10 border-b border-slate-200 pt-10 pb-16 md:grid-cols-[minmax(0,1.5fr)_minmax(15rem,0.7fr)] md:items-end md:gap-16 md:pt-16 md:pb-24 dark:border-slate-800">
				<div className="space-y-7">
					<p className="font-mono text-xs font-medium tracking-[0.2em] text-teal-700 uppercase dark:text-teal-300">
						{t("hero.eyebrow")}
					</p>
					<h1 className="max-w-3xl font-display text-5xl leading-[1.05] font-semibold tracking-[-0.045em] text-slate-950 sm:text-6xl lg:text-7xl dark:text-white">
						{t("hero.title")}
					</h1>
					<p className="max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
						{t("hero.subtitle")}
					</p>
					<div className="flex flex-wrap gap-5 pt-2">
						<Link
							to={`/${activeLang}/projects`}
							className="inline-flex items-center border-b border-teal-700 pb-1 text-sm font-semibold text-teal-800 hover:border-teal-500 dark:text-teal-300"
						>
							{t("hero.projectsLink")}
							<span aria-hidden="true" className="ml-2">
								↗
							</span>
						</Link>
						<Link
							to={`/${activeLang}/contact`}
							className="inline-flex items-center border-b border-slate-400 pb-1 text-sm font-semibold text-slate-700 hover:border-slate-800 dark:border-slate-600 dark:text-slate-300 dark:hover:border-white"
						>
							{t("hero.contactLink")}
						</Link>
					</div>
				</div>
				<div className="space-y-5 md:mb-2">
					<HeroVisual />
					<aside className="border-l-2 border-teal-600 pl-5">
						<p className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
							{t("hero.principleLabel")}
						</p>
						<p className="mt-3 max-w-xs text-base leading-7 text-slate-700 dark:text-slate-300">
							{t("hero.principle")}
						</p>
					</aside>
				</div>
			</section>

			<section className="space-y-8">
				<div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
					<div>
						<p className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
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
						className="text-sm font-semibold text-teal-800 hover:underline dark:text-teal-300"
					>
						{t("projects.viewAll")} ↗
					</Link>
				</div>
				<div className="grid gap-10 md:grid-cols-2 md:gap-8">
					{selectedProjects.map((project) => (
						<ProjectCard
							key={project.slug}
							project={project}
							lang={activeLang}
						/>
					))}
				</div>
			</section>

			<section className="space-y-8 border-y border-slate-200 py-12 md:py-16 dark:border-slate-800">
				<header className="max-w-3xl space-y-4">
					<p className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
						02 / {t("capabilities.label")}
					</p>
					<h2 className="font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
						{t("capabilities.title")}
					</h2>
					<p className="max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300">
						{t("capabilities.intro")}
					</p>
				</header>
				<div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
					{capabilityItems.map(({ key, slug }, index) => (
						<article
							key={key}
							className="border-t border-slate-200 pt-4 dark:border-slate-800"
						>
							<p className="font-mono text-xs text-teal-700 dark:text-teal-300">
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
								className="mt-4 inline-flex text-sm font-semibold text-teal-800 hover:underline dark:text-teal-300"
							>
								{t("capabilities.evidenceLink")} ↗
							</Link>
						</article>
					))}
				</div>
			</section>

			<section className="grid gap-8 md:grid-cols-[0.7fr_1.3fr]">
				<p className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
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
						className="inline-flex border-b border-teal-700 pb-1 text-sm font-semibold text-teal-800 dark:text-teal-300"
					>
						{t("philosophy.link")} ↗
					</Link>
				</div>
			</section>

			<section className="grid gap-6 border-t-2 border-teal-700 pt-8 md:grid-cols-[1fr_auto] md:items-end dark:border-teal-300">
				<div className="max-w-2xl space-y-3">
					<p className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
						04 / {t("homeContact.label")}
					</p>
					<h2 className="font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
						{t("homeContact.title")}
					</h2>
					<p className="text-base leading-7 text-slate-600 dark:text-slate-300">
						{t("homeContact.body")}
					</p>
				</div>
				<Link
					to={`/${activeLang}/contact`}
					className="inline-flex w-fit items-center border-b border-teal-700 pb-1 text-sm font-semibold text-teal-800 dark:text-teal-300"
				>
					{t("homeContact.link")} ↗
				</Link>
			</section>
		</div>
	);
}
