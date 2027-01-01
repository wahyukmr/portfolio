import "./app.css";

import { useEffect } from "react";
import { I18nextProvider } from "react-i18next";
import {
	isRouteErrorResponse,
	Link,
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
	useParams,
	useRouteError,
} from "react-router";

import { ThemeProvider } from "~/components/providers/ThemeProvider";
import {
	installRuntimeDiagnostics,
	reportRuntimeDiagnostic,
} from "~/lib/diagnostics/runtime-diagnostics";
import i18n from "~/lib/i18n";
import { DEFAULT_LANG, isSupportedLang } from "~/lib/locale-config";

import type { Route } from "./+types/root";

const themeScript = `
  (function () {
    var root = document.documentElement;

    var savedTheme = null;

    try {
      savedTheme = localStorage.getItem("theme");
    } catch (error) {
      console.error("Theme preference is unavailable:", error);
    }

    var systemDark = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    var shouldUseDark = savedTheme === "dark" ||
      (savedTheme !== "light" && systemDark);

    root.classList.toggle("dark", shouldUseDark);
  })();
`;

export const links: Route.LinksFunction = () => [
	{
		rel: "preload",
		href: "/fonts/GeneralSans-Bold.woff2",
		as: "font",
		type: "font/woff2",
		crossOrigin: "anonymous",
	},
	{
		rel: "preload",
		href: "/fonts/GeneralSans-Semibold.woff2",
		as: "font",
		type: "font/woff2",
		crossOrigin: "anonymous",
	},
	{ rel: "manifest", href: "/site.webmanifest" },
	{ rel: "shortcut icon", href: "/favicon.ico" },
	{
		rel: "icon",
		type: "image/png",
		sizes: "192x192",
		href: "/web-app-manifest-192x192.png",
	},
	{
		rel: "icon",
		type: "image/png",
		sizes: "96x96",
		href: "/favicon-96x96.png",
	},
	{
		rel: "icon",
		type: "image/png",
		sizes: "32x32",
		href: "/favicon-32x32.png",
	},
	{
		rel: "icon",
		type: "image/png",
		sizes: "16x16",
		href: "/favicon-16x16.png",
	},
	{
		rel: "apple-touch-icon",
		sizes: "180x180",
		href: "/apple-icon-180x180.png",
	},
];

export function Layout({ children }: { children: React.ReactNode }) {
	const { lang } = useParams();
	const hasLangPrefix = isSupportedLang(lang);
	const activeLang = hasLangPrefix ? lang : DEFAULT_LANG;

	return (
		<html lang={activeLang} suppressHydrationWarning>
			<head>
				<meta charSet="utf-8" />
				<meta
					name="viewport"
					content="width=device-width, initial-scale=1, viewport-fit=cover"
				/>
				<meta
					name="google-site-verification"
					content="0Q18gPj0in3QgprFJlzBh9Up5boSopBIOaZM44GqtC8"
				/>

				<script dangerouslySetInnerHTML={{ __html: themeScript }} />

				<meta name="author" content="Wahyu Komarudin Hidayah" />

				<meta property="og:type" content="website" />
				<meta property="og:site_name" content="wahyukmr" />
				<meta
					property="og:locale"
					content={activeLang === "id" ? "id_ID" : "en_US"}
				/>
				<meta
					property="og:locale:alternate"
					content={activeLang === "id" ? "en_US" : "id_ID"}
				/>

				<meta
					name="theme-color"
					content="#f5f0eb"
					media="(prefers-color-scheme: light)"
				/>
				<meta
					name="theme-color"
					content="#17131d"
					media="(prefers-color-scheme: dark)"
				/>
				<meta name="msapplication-TileColor" content="#f5f0eb" />
				<meta name="msapplication-TileImage" content="/ms-icon-144x144.png" />
				<meta name="msapplication-config" content="/browserconfig.xml" />

				<Meta />
				<Links />
			</head>
			<body className="flex min-h-screen flex-col">
				<ThemeProvider>{children}</ThemeProvider>
				<ScrollRestoration />
				<Scripts />
			</body>
		</html>
	);
}

function RuntimeDiagnostics() {
	useEffect(() => installRuntimeDiagnostics(window), []);
	return null;
}

export default function App() {
	return (
		<I18nextProvider i18n={i18n}>
			<RuntimeDiagnostics />
			<Outlet />
		</I18nextProvider>
	);
}

export function ErrorBoundary() {
	const error = useRouteError();
	const { lang } = useParams();
	const activeLang = isSupportedLang(lang) ? lang : DEFAULT_LANG;
	const t = i18n.getFixedT(activeLang, "common");

	const is404 = isRouteErrorResponse(error) && error.status === 404;

	useEffect(() => {
		if (is404) return;

		if (isRouteErrorResponse(error)) {
			reportRuntimeDiagnostic({
				severity: "error",
				source: "react.route-error-boundary",
				message: `React Router returned HTTP ${error.status}.`,
				context: { status: error.status },
			});
			return;
		}

		reportRuntimeDiagnostic({
			severity: "error",
			source: "react.route-error-boundary",
			error,
			message: "A route failed to render.",
		});
	}, [error, is404]);

	const pageTitle = is404
		? t("meta.notFoundMetaTitle")
		: `${t("error.serverErrorTitle")} — Wahyu Komarudin Hidayah`;

	return (
		<div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
			<title>{pageTitle}</title>
			<meta name="robots" content="noindex, nofollow" />

			<span className="text-6xl font-extrabold text-pink-700 dark:text-pink-300">
				{is404 ? t("error.notFoundCode") : "500"}
			</span>
			<h1 className="mt-4 text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-white">
				{is404 ? t("error.notFoundTitle") : t("error.serverErrorTitle")}
			</h1>
			<p className="mt-2 max-w-md text-zinc-600 dark:text-zinc-400">
				{is404 ? t("error.notFoundDesc") : t("error.serverErrorDesc")}
			</p>
			<Link
				to={`/${activeLang}`}
				className="mt-8 rounded-lg bg-pink-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600 dark:bg-pink-600 dark:hover:bg-pink-500"
			>
				{t("error.backHome")}
			</Link>
		</div>
	);
}
