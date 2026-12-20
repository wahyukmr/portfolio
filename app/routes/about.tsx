import { Link, useParams } from "react-router";

import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import i18n, { fallbackLng, isSupportedLang } from "~/lib/i18n";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/about";

export function meta({ params }: Route.MetaArgs) {
	const lang = isSupportedLang(params.lang) ? params.lang : fallbackLng;
	const t = i18n.getFixedT(lang);
	return [
		{ title: t("meta.aboutTitle") },
		{
			name: "robots",
			content: isSupportedLang(params.lang)
				? "index, follow"
				: "noindex, nofollow",
		},
		{ name: "description", content: t("meta.aboutDescription") },
		{ property: "og:title", content: t("meta.aboutTitle") },
		{ property: "og:description", content: t("meta.aboutDescription") },
		{ name: "twitter:card", content: "summary" },
		{ name: "twitter:title", content: t("meta.aboutTitle") },
		{ name: "twitter:description", content: t("meta.aboutDescription") },
	];
}

export default function AboutPage() {
	const { lang } = useParams();
	const { t } = useLocaleTranslation();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;
	const beliefs = t("about.beliefs", { returnObjects: true }) as string[];

	return (
		<article className="mx-auto max-w-4xl space-y-16 py-6 sm:py-10">
			<header className="max-w-3xl space-y-6 border-b border-slate-200 pb-12 dark:border-slate-800">
				<p className="font-mono text-xs tracking-[0.2em] text-teal-700 uppercase dark:text-teal-300">
					{t("about.label")}
				</p>
				<h1 className="font-display text-4xl leading-tight font-semibold tracking-[-0.035em] text-slate-950 sm:text-5xl dark:text-white">
					{t("about.title")}
				</h1>
				<p className="text-xl leading-8 text-slate-600 dark:text-slate-300">
					{t("about.intro")}
				</p>
			</header>

			<RevealOnScroll>
				<section className="grid gap-5 md:grid-cols-[0.65fr_1.35fr]">
					<h2 className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
						01 / {t("about.approachTitle")}
					</h2>
					<p className="max-w-2xl text-base leading-8 text-slate-700 dark:text-slate-300">
						{t("about.approach")}
					</p>
				</section>
			</RevealOnScroll>

			<RevealOnScroll>
				<section className="grid gap-5 border-y border-slate-200 py-10 md:grid-cols-[0.65fr_1.35fr] dark:border-slate-800">
					<h2 className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
						02 / {t("about.focusTitle")}
					</h2>
					<p className="max-w-2xl text-base leading-8 text-slate-700 dark:text-slate-300">
						{t("about.focus")}
					</p>
				</section>
			</RevealOnScroll>

			<RevealOnScroll>
				<section className="grid gap-5 md:grid-cols-[0.65fr_1.35fr]">
					<h2 className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
						03 / {t("about.beliefTitle")}
					</h2>
					<ul className="max-w-2xl divide-y divide-slate-200 dark:divide-slate-800">
						{beliefs.map((belief, index) => (
							<li
								key={belief}
								className="flex gap-5 py-4 text-base leading-7 text-slate-700 first:pt-0 dark:text-slate-300"
							>
								<span className="font-mono text-xs text-teal-700 dark:text-teal-300">
									0{index + 1}
								</span>
								<span>{belief}</span>
							</li>
						))}
					</ul>
				</section>
			</RevealOnScroll>

			<RevealOnScroll>
				<section className="grid gap-5 border-t border-slate-200 pt-10 md:grid-cols-[0.65fr_1.35fr] dark:border-slate-800">
					<div>
						<p className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
							04 / {t("about.nextLabel")}
						</p>
						<h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
							{t("about.nextTitle")}
						</h2>
					</div>
					<div className="flex flex-wrap items-end gap-x-6 gap-y-3">
						<Link
							to={`/${activeLang}/projects`}
							className="group inline-flex items-center gap-1 border-b border-teal-700 pb-1 text-sm font-semibold text-teal-800 dark:text-teal-300"
						>
							{t("about.projectsLink")}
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
		</article>
	);
}
