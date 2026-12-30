import {
	ArrowUpRight,
	Braces,
	Code2,
	Database,
	Layers3,
	ShieldCheck,
} from "lucide-react";
import { Link, useParams } from "react-router";

import { RevealOnScroll } from "~/components/shared/RevealOnScroll";
import i18n from "~/lib/i18n";
import { DEFAULT_LANG, isSupportedLang } from "~/lib/locale-config";
import { createPageMetadata } from "~/lib/seo";
import { SITE_URL } from "~/lib/site-origin";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/about";

const practiceIcons = [Code2, Braces, Database, Layers3, ShieldCheck];

export function meta({ params }: Route.MetaArgs) {
	const activeLang = isSupportedLang(params.lang) ? params.lang : DEFAULT_LANG;
	const t = i18n.getFixedT(activeLang, "about");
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

export default function AboutPage() {
	const { lang } = useParams();
	const { t } = useLocaleTranslation("about");
	const activeLang = isSupportedLang(lang) ? lang : DEFAULT_LANG;
	const beliefs = t("about.beliefs", { returnObjects: true }) as string[];
	const practiceAreas = t("about.practiceAreas", {
		returnObjects: true,
	}) as string[];

	return (
		<article className="about-page">
			<header className="about-page__header">
				<div className="about-page__intro">
					<p className="about-page__eyebrow">
						<span aria-hidden="true" />
						{t("about.label")}
					</p>
					<h1>{t("about.title")}</h1>
					<p>{t("about.intro")}</p>
				</div>
				<aside
					className="about-page__practice"
					aria-label={t("about.practiceLabel")}
				>
					<p className="about-page__micro-label">{t("about.practiceLabel")}</p>
					<ul>
						{practiceAreas.map((area, index) => {
							const Icon = practiceIcons[index] ?? Code2;
							return (
								<li key={area}>
									<Icon size={15} aria-hidden="true" />
									<span>{area}</span>
								</li>
							);
						})}
					</ul>
				</aside>
			</header>

			<RevealOnScroll>
				<section className="about-page__section">
					<div className="about-page__section-label">
						<span>01</span>
						<h2>{t("about.approachTitle")}</h2>
					</div>
					<p className="about-page__section-copy">{t("about.approach")}</p>
				</section>
			</RevealOnScroll>

			<RevealOnScroll>
				<section className="about-page__section about-page__section--focus">
					<div className="about-page__section-label">
						<span>02</span>
						<h2>{t("about.focusTitle")}</h2>
					</div>
					<div className="about-page__focus-copy">
						<p className="about-page__section-copy">{t("about.focus")}</p>
						<div className="about-page__focus-rule" aria-hidden="true">
							<span />
							<span />
							<span />
						</div>
					</div>
				</section>
			</RevealOnScroll>

			<RevealOnScroll>
				<section className="about-page__section">
					<div className="about-page__section-label">
						<span>03</span>
						<h2>{t("about.beliefTitle")}</h2>
					</div>
					<ol className="about-page__beliefs">
						{beliefs.map((belief, index) => (
							<li key={belief}>
								<span>{String(index + 1).padStart(2, "0")}</span>
								<p>{belief}</p>
							</li>
						))}
					</ol>
				</section>
			</RevealOnScroll>

			<RevealOnScroll>
				<section className="about-page__next">
					<div>
						<p className="about-page__micro-label">{t("about.nextLabel")}</p>
						<h2>{t("about.nextTitle")}</h2>
					</div>
					<Link to={`/${activeLang}/projects`}>
						{t("about.projectsLink")}
						<ArrowUpRight size={17} aria-hidden="true" />
					</Link>
				</section>
			</RevealOnScroll>
		</article>
	);
}
