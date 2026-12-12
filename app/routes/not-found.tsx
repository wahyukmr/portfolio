import { Link, useParams } from "react-router";

import i18n, { fallbackLng, isSupportedLang } from "~/lib/i18n";

import type { Route } from "./+types/not-found";

export function meta({ params }: Route.MetaArgs) {
	const activeLang = isSupportedLang(params.lang) ? params.lang : fallbackLng;
	const t = i18n.getFixedT(activeLang);

	return [
		{ title: t("meta.notFoundMetaTitle") },
		{ name: "robots", content: "noindex, nofollow" },
	];
}

export default function NotFoundRoute() {
	const { lang } = useParams();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;
	const t = i18n.getFixedT(activeLang);

	return (
		<section className="mx-auto flex max-w-xl flex-col items-center py-16 text-center sm:py-24">
			<span className="font-mono text-6xl font-extrabold text-teal-700 dark:text-teal-300">
				{t("error.notFoundCode")}
			</span>
			<h1 className="mt-4 text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-white">
				{t("error.notFoundTitle")}
			</h1>
			<p className="mt-2 max-w-md text-zinc-600 dark:text-zinc-400">
				{t("error.notFoundDesc")}
			</p>
			<Link
				to={`/${activeLang}`}
				className="mt-8 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-600 dark:bg-teal-600 dark:hover:bg-teal-500"
			>
				{t("error.backHome")}
			</Link>
		</section>
	);
}
