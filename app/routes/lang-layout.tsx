import { useEffect, ViewTransition } from "react";
import { Outlet, useLocation, useParams } from "react-router";

import { ContactCta } from "~/components/shared/ContactCta";
import { HeroSceneStatusProvider } from "~/components/three/HeroSceneStatus";
import { PersistentHeroSceneHost } from "~/components/three/PersistentHeroSceneHost";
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
	const isHomeRoute = restPath === "" || restPath === "/";

	return (
		<>
			<link rel="canonical" href={`${SITE_URL}/${lang}${restPath}`} />
			{supportedLngs.map((language) => (
				<link
					key={language}
					rel="alternate"
					hrefLang={language}
					href={`${SITE_URL}/${language}${restPath}`}
				/>
			))}
			<link
				rel="alternate"
				hrefLang="x-default"
				href={`${SITE_URL}/${fallbackLng}${restPath}`}
			/>
			<meta property="og:url" content={`${SITE_URL}${normalizedPathname}`} />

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
