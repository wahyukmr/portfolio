import { FolderKanban, House, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, matchPath, useLocation, useParams } from "react-router";

import { fallbackLng, isSupportedLang, type SupportedLang } from "~/lib/i18n";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
	const { t } = useLocaleTranslation();
	const { lang } = useParams();
	const location = useLocation();
	const [isCompact, setIsCompact] = useState(false);

	useEffect(() => {
		const desktopViewport = window.matchMedia("(min-width: 48rem)");
		let frame = 0;

		const updateCompactState = () => {
			if (frame) return;
			frame = window.requestAnimationFrame(() => {
				frame = 0;
				const y = window.scrollY;
				setIsCompact((prev) => (prev ? y > 16 : y > 36));
			});
		};

		const handleViewportChange = (event: MediaQueryListEvent) => {
			if (event.matches) {
				updateCompactState();
				window.addEventListener("scroll", updateCompactState, {
					passive: true,
				});
				return;
			}

			window.removeEventListener("scroll", updateCompactState);
			if (frame) {
				window.cancelAnimationFrame(frame);
				frame = 0;
			}
			setIsCompact(false);
		};

		if (desktopViewport.matches) {
			updateCompactState();
			window.addEventListener("scroll", updateCompactState, {
				passive: true,
			});
		}
		desktopViewport.addEventListener("change", handleViewportChange);

		return () => {
			desktopViewport.removeEventListener("change", handleViewportChange);
			window.removeEventListener("scroll", updateCompactState);
			if (frame) window.cancelAnimationFrame(frame);
		};
	}, []);

	const currentLang: SupportedLang = isSupportedLang(lang) ? lang : fallbackLng;
	const targetLang: SupportedLang = currentLang === "id" ? "en" : "id";
	const segments = location.pathname.split("/");
	const switchLangPath = isSupportedLang(segments[1])
		? ["", targetLang, ...segments.slice(2)].join("/")
		: `/${targetLang}`;

	const navigationItems = [
		{
			label: t("nav.home"),
			to: `/${currentLang}`,
			icon: House,
			end: true,
		},
		{
			label: t("nav.about"),
			to: `/${currentLang}/about`,
			icon: UserRound,
			end: true,
		},
		{
			label: t("nav.projects"),
			to: `/${currentLang}/projects`,
			icon: FolderKanban,
			end: false,
		},
	];

	const isNavigationItemActive = (item: { to: string; end: boolean }) => {
		return (
			matchPath(
				{
					path: item.to,
					end: item.end,
				},
				location.pathname,
			) !== null
		);
	};

	const languageSwitcher = (
		<Link
			to={switchLangPath}
			aria-label={t("nav.switchLanguage", {
				language: targetLang.toUpperCase(),
			})}
			className="inline-flex h-11 min-w-11 items-center justify-center rounded-full border border-slate-200/80 bg-white/65 px-3 text-[0.7rem] font-semibold tracking-[0.12em] text-slate-700 uppercase transition duration-200 focus-visible:outline-offset-4 active:scale-[0.97] md:hover:-translate-y-0.5 md:hover:border-pink-600/40 md:hover:bg-pink-50 md:hover:text-pink-800 dark:border-slate-700/80 dark:bg-slate-900/55 dark:text-slate-200 dark:md:hover:border-pink-400/40 dark:md:hover:bg-pink-400/10 dark:md:hover:text-pink-200"
		>
			{targetLang}
		</Link>
	);

	return (
		<header className="relative z-50">
			{/* Keeps the fixed desktop pill from overlapping the first page section. */}
			<div aria-hidden="true" className="hidden h-16 md:block" />

			<div className="mobile-site-header mx-auto flex h-auto min-h-18 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-3 sm:px-8 md:hidden">
				<Link
					to={`/${currentLang}`}
					className="mobile-site-brand inline-flex min-h-11 max-w-full min-w-0 items-center font-display text-lg font-semibold tracking-tight text-slate-950 dark:text-white"
				>
					wahyukmr<span className="text-pink-600 dark:text-pink-300">.</span>
				</Link>
				<div className="mobile-site-controls ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
					{languageSwitcher}
					<ThemeToggle />
				</div>
			</div>

			<div className="desktop-nav-shell pointer-events-none fixed inset-x-0 top-3 z-50 hidden px-4 md:block">
				<div className="mx-auto flex max-w-6xl justify-center">
					<div
						data-testid="desktop-floating-navigation"
						data-compact={isCompact}
						className="desktop-nav-pill pointer-events-auto relative isolate flex min-h-17 w-full items-center justify-between gap-4 overflow-hidden rounded-full border border-white/75 bg-white/75 px-6 py-2 transition-[max-width,padding,transform,box-shadow,background-color] duration-300 ease-out motion-reduce:transition-none dark:border-slate-700/80 dark:bg-slate-950/72"
					>
						<Link
							to={`/${currentLang}`}
							className="site-nav-brand relative z-10 shrink-0 font-display text-base font-semibold tracking-tight text-slate-950 transition-[font-size] duration-300 dark:text-white"
						>
							wahyukmr
							<span className="text-pink-600 dark:text-pink-300">.</span>
						</Link>

						<span
							aria-hidden="true"
							className="desktop-nav-divider relative z-10 h-6 w-px shrink-0 bg-slate-200 transition-opacity duration-200 dark:bg-slate-700"
						/>

						<nav
							aria-label={t("nav.primary")}
							className="relative z-10 flex items-center gap-1"
						>
							{navigationItems.map((item) => {
								const isActive = isNavigationItemActive(item);

								return (
									<Link
										key={item.to}
										to={item.to}
										aria-current={isActive ? "page" : undefined}
										className={`desktop-nav-link inline-flex min-h-11 items-center rounded-full px-3.5 py-2 text-[0.82rem] font-medium transition-[color,background-color,transform] duration-200 motion-reduce:transition-none ${
											isActive
												? "bg-pink-50 text-pink-800 dark:bg-pink-300/12 dark:text-pink-200"
												: "text-slate-600 hover:-translate-y-0.5 hover:bg-slate-100/80 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
										}`}
									>
										{item.label}
									</Link>
								);
							})}
						</nav>

						<span
							aria-hidden="true"
							className="desktop-nav-divider relative z-10 h-6 w-px shrink-0 bg-slate-200 transition-opacity duration-200 dark:bg-slate-700"
						/>

						<div className="relative z-10 flex shrink-0 items-center gap-2">
							{languageSwitcher}
							<ThemeToggle />
						</div>
					</div>
				</div>
			</div>

			<nav
				data-testid="mobile-tab-bar"
				aria-label={t("nav.primary")}
				className="mobile-tab-bar grid md:hidden"
			>
				{navigationItems.map((item) => {
					const Icon = item.icon;
					const isActive = isNavigationItemActive(item);

					return (
						<Link
							key={item.to}
							to={item.to}
							aria-current={isActive ? "page" : undefined}
							className={`mobile-tab-link relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-[1.1rem] px-2 py-1.5 text-[0.68rem] font-medium transition-[color,background-color,transform] duration-200 focus-visible:outline-offset-2 ${
								isActive
									? "bg-pink-50 text-pink-800 dark:bg-pink-300/12 dark:text-pink-200"
									: "text-slate-700 dark:text-slate-300"
							}`}
						>
							<Icon aria-hidden="true" size={19} strokeWidth={1.9} />

							<span className="relative z-10 leading-none">{item.label}</span>
						</Link>
					);
				})}
			</nav>
		</header>
	);
}
