import { Link, useParams } from "react-router";

import i18n, { fallbackLng, isSupportedLang } from "~/lib/i18n";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import type { Route } from "./+types/contact";

export function meta({ params }: Route.MetaArgs) {
	const lang = isSupportedLang(params.lang) ? params.lang : fallbackLng;
	const t = i18n.getFixedT(lang);
	return [
		{ title: t("meta.contactTitle") },
		{
			name: "robots",
			content: isSupportedLang(params.lang)
				? "index, follow"
				: "noindex, nofollow",
		},
		{ name: "description", content: t("meta.contactDescription") },
		{ property: "og:title", content: t("meta.contactTitle") },
		{ property: "og:description", content: t("meta.contactDescription") },
		{ name: "twitter:card", content: "summary" },
		{ name: "twitter:title", content: t("meta.contactTitle") },
		{ name: "twitter:description", content: t("meta.contactDescription") },
	];
}

export default function ContactPage() {
	const { t } = useLocaleTranslation();
	const { lang } = useParams();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;

	return (
		<section className="mx-auto max-w-4xl space-y-10 py-8 sm:py-16">
			<p className="font-mono text-xs tracking-[0.2em] text-teal-700 uppercase dark:text-teal-300">
				{t("contact.label")}
			</p>
			<h1 className="max-w-3xl font-display text-4xl leading-tight font-semibold tracking-[-0.04em] text-slate-950 sm:text-6xl dark:text-white">
				{t("contact.title")}
			</h1>
			<p className="max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
				{t("contact.body")}
			</p>
			<div className="border-t border-slate-200 pt-7 dark:border-slate-800">
				<p className="max-w-2xl text-sm leading-7 text-slate-500 dark:text-slate-400">
					{t("contact.platformNote")}
				</p>
				<Link
					to={`/${activeLang}/projects`}
					className="mt-5 inline-flex text-sm font-semibold text-slate-700 hover:underline dark:text-slate-300"
				>
					{t("contact.projects")} →
				</Link>
			</div>
		</section>
	);
}
