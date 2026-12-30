import { useEffect, ViewTransition } from "react";
import { Outlet, useLocation, useParams } from "react-router";

import { ContactCta } from "~/components/shared/ContactCta";
import { Navbar } from "~/components/ui/Navbar";
import {
	HeroSceneStatusProvider,
	PersistentHeroSceneHost,
} from "~/features/home";
import {
	getLocalizedPathAlternates,
	isSupportedLang,
	SUPPORTED_LANGS,
} from "~/lib/locale-config";
import { SITE_URL } from "~/lib/site-origin";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import NotFoundRoute from "./not-found";

export default function LangLayout() {
	const { lang } = useParams();
	const location = useLocation();
	const { t } = useLocaleTranslation("common");
	useEffect(() => {
		if (!isSupportedLang(lang)) return;

		document.documentElement.lang = lang;

		try {
			localStorage.setItem("preferred_lang", lang);
		} catch {
			// Storage may be unavailable; the active route remains usable.
		}
	}, [lang]);

	if (!isSupportedLang(lang)) {
		return <NotFoundRoute />;
	}

	const normalizedPathname =
		location.pathname.length > 1
			? location.pathname.replace(/\/+$/, "")
			: location.pathname;
	const localizedPaths = getLocalizedPathAlternates(normalizedPathname);
	const canonicalPath = localizedPaths[lang];
	const isHomeRoute = canonicalPath === `/${lang}`;

	return (
		<>
			<link rel="canonical" href={`${SITE_URL}${canonicalPath}`} />
			{SUPPORTED_LANGS.map((language) => (
				<link
					key={language}
					rel="alternate"
					hrefLang={language}
					href={`${SITE_URL}${localizedPaths[language]}`}
				/>
			))}
			<link
				rel="alternate"
				hrefLang="x-default"
				href={`${SITE_URL}${localizedPaths.xDefault}`}
			/>
			<meta property="og:url" content={`${SITE_URL}${canonicalPath}`} />

			<HeroSceneStatusProvider>
				<div className="flex min-h-screen flex-col pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">
					<a
						href="#main-content"
						className="sr-only z-50 bg-white px-4 py-3 font-semibold text-slate-950 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:outline-2 focus:outline-offset-2 focus:outline-pink-700"
					>
						{t("accessibility.skipToContent")}
					</a>
					<Navbar />
					<ViewTransition update="hero-scene-route-transition">
						<PersistentHeroSceneHost active={isHomeRoute} />
					</ViewTransition>
					<main
						id="main-content"
						tabIndex={-1}
						className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 sm:px-8"
					>
						<ViewTransition update="portfolio-route-transition">
							<Outlet />
						</ViewTransition>
					</main>
					<div className="mx-auto w-full max-w-6xl px-5 pb-10 sm:px-8">
						<ContactCta />
					</div>
					<footer className="site-footer">
						<div className="site-footer__inner">
							<p suppressHydrationWarning>
								© {new Date().getFullYear()} wahyukmr. {t("footer.rights")}
							</p>
							<p className="site-footer__language">{lang}</p>
						</div>
					</footer>
				</div>
			</HeroSceneStatusProvider>
		</>
	);
}
