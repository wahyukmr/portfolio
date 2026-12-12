import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useParams } from "react-router";

import { fallbackLng, isSupportedLang, type SupportedLang } from "~/lib/i18n";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
	const { t } = useLocaleTranslation();
	const { lang } = useParams();
	const location = useLocation();
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const menuButtonRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!isMenuOpen) return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setIsMenuOpen(false);
				menuButtonRef.current?.focus();
			}
		};

		document.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [isMenuOpen]);

	const currentLang: SupportedLang = isSupportedLang(lang) ? lang : fallbackLng;
	const targetLang: SupportedLang = currentLang === "id" ? "en" : "id";
	const segments = location.pathname.split("/");
	const switchLangPath = isSupportedLang(segments[1])
		? ["", targetLang, ...segments.slice(2)].join("/")
		: `/${targetLang}`;

	const closeMenu = () => setIsMenuOpen(false);
	const navLinkClass = ({ isActive }: { isActive: boolean }) =>
		`block py-2 text-sm font-medium transition-colors ${
			isActive
				? "text-teal-700 dark:text-teal-300"
				: "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
		}`;

	return (
		<header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
			<div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
				<Link
					to={`/${currentLang}`}
					onClick={closeMenu}
					className="font-display text-lg font-semibold tracking-tight text-slate-950 dark:text-white"
				>
					wahyukmr<span className="text-teal-600 dark:text-teal-300">.</span>
				</Link>

				<button
					ref={menuButtonRef}
					type="button"
					className="inline-flex size-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 md:hidden dark:border-slate-700 dark:text-slate-200"
					aria-expanded={isMenuOpen}
					aria-controls="mobile-navigation"
					aria-label={isMenuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
					onClick={() => setIsMenuOpen((open) => !open)}
				>
					<span aria-hidden="true" className="text-xl leading-none">
						{isMenuOpen ? "×" : "☰"}
					</span>
				</button>

				<div
					id="mobile-navigation"
					className={`${
						isMenuOpen ? "flex" : "hidden"
					} absolute top-full right-0 left-0 flex-col gap-3 border-b border-slate-200 bg-white px-5 py-4 md:static md:flex md:flex-row md:items-center md:gap-7 md:border-0 md:bg-transparent md:p-0 dark:border-slate-800 dark:bg-slate-950 md:dark:bg-transparent`}
				>
					<nav
						aria-label={t("nav.primary")}
						className="flex flex-col gap-1 md:flex-row md:items-center md:gap-6"
					>
						<NavLink
							to={`/${currentLang}`}
							end
							className={navLinkClass}
							onClick={closeMenu}
						>
							{t("nav.home")}
						</NavLink>
						<NavLink
							to={`/${currentLang}/about`}
							className={navLinkClass}
							onClick={closeMenu}
						>
							{t("nav.about")}
						</NavLink>
						<NavLink
							to={`/${currentLang}/projects`}
							className={navLinkClass}
							onClick={closeMenu}
						>
							{t("nav.projects")}
						</NavLink>
						<NavLink
							to={`/${currentLang}/contact`}
							className={navLinkClass}
							onClick={closeMenu}
						>
							{t("nav.contact")}
						</NavLink>
					</nav>

					<div className="flex items-center gap-2 border-t border-slate-200 pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-5 dark:border-slate-800">
						<Link
							to={switchLangPath}
							onClick={() => {
								closeMenu();
								try {
									localStorage.setItem("preferred_lang", targetLang);
								} catch {
									// Language switching still works when storage is unavailable.
								}
							}}
							aria-label={t("nav.switchLanguage", {
								language: targetLang.toUpperCase(),
							})}
							className="inline-flex h-9 items-center rounded-md border border-slate-200 px-3 text-xs font-semibold tracking-wider text-slate-700 uppercase hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
						>
							{targetLang}
						</Link>
						<ThemeToggle />
					</div>
				</div>
			</div>
		</header>
	);
}
