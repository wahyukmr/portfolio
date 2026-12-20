import { useEffect, ViewTransition } from "react";
import { Outlet, useLocation, useParams } from "react-router";

import { Navbar } from "~/components/ui/Navbar";
import {
	fallbackLng,
	isSupportedLang,
	SITE_URL,
	supportedLngs,
} from "~/lib/i18n";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import NotFoundRoute from "./not-found";

export default function LangLayout() {
	const { lang } = useParams();
	const location = useLocation();
	const { t } = useLocaleTranslation();
	const isValidLang = isSupportedLang(lang);

	useEffect(() => {
		if (!isValidLang || !lang) return;

		document.documentElement.lang = lang;

		try {
			localStorage.setItem("preferred_lang", lang);
		} catch {
			// Storage may be unavailable; the active route remains usable.
		}
	}, [isValidLang, lang]);

	if (!isValidLang || !lang) {
		return <NotFoundRoute />;
	}

	const normalizedPathname =
		location.pathname.length > 1
			? location.pathname.replace(/\/+$/, "")
			: location.pathname;
	const restPath = normalizedPathname.replace(new RegExp(`^/${lang}`), "");

	return (
		<>
			<link rel="canonical" href={`${SITE_URL}/${lang}${restPath}`} />
			{supportedLngs.map((lang) => (
				<link
					key={lang}
					rel="alternate"
					hrefLang={lang}
					href={`${SITE_URL}/${lang}${restPath}`}
				/>
			))}
			<link
				rel="alternate"
				hrefLang="x-default"
				href={`${SITE_URL}/${fallbackLng}${restPath}`}
			/>
			<meta property="og:url" content={`${SITE_URL}${normalizedPathname}`} />

			<div className="flex min-h-screen flex-col pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">
				<a
					href="#main-content"
					className="sr-only z-50 bg-white px-4 py-3 font-semibold text-slate-950 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:outline-2 focus:outline-offset-2 focus:outline-teal-700"
				>
					{t("accessibility.skipToContent")}
				</a>
				<Navbar />
				<main
					id="main-content"
					tabIndex={-1}
					className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 sm:px-8"
				>
					<ViewTransition
						key={location.pathname}
						update="portfolio-route-transition"
					>
						<Outlet />
					</ViewTransition>
				</main>
				<footer className="border-t border-slate-200/80 py-8 dark:border-slate-800/80">
					<div className="mx-auto flex max-w-6xl items-center justify-between px-5 text-sm text-slate-500 sm:px-8 dark:text-slate-400">
						<p suppressHydrationWarning>
							© {new Date().getFullYear()} wahyukmr. {t("footer.rights")}
						</p>
						<p className="text-xs font-medium tracking-wider uppercase">
							{lang}
						</p>
					</div>
				</footer>
			</div>
		</>
	);
}
