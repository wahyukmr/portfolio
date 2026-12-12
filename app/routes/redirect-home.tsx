import { useEffect } from "react";
import { type MetaFunction, useNavigate } from "react-router";

import { resolveInitialLanguage } from "~/lib/site-config";

export const meta: MetaFunction = () => [
	{ name: "robots", content: "noindex, nofollow" },
];

function detectInitialLanguage() {
	let preferredLanguage: string | null = null;

	try {
		preferredLanguage = localStorage.getItem("preferred_lang");
	} catch {
		// Storage may be unavailable; continue with browser language detection.
	}

	const browserLanguage =
		typeof navigator !== "undefined" ? navigator.language : null;

	return resolveInitialLanguage(preferredLanguage, browserLanguage);
}

export default function RedirectHome() {
	const navigate = useNavigate();

	useEffect(() => {
		const targetLang = detectInitialLanguage();
		navigate(`/${targetLang}`, { replace: true });
	}, [navigate]);

	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
			<div
				aria-hidden="true"
				className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600 motion-reduce:animate-none dark:border-zinc-700 dark:border-t-blue-400"
			/>
			<p className="text-sm text-zinc-600 dark:text-zinc-400">
				Choose your language / Pilih bahasa
			</p>
			<nav
				aria-label="Language selection"
				className="flex gap-4 text-sm font-semibold"
			>
				<a className="underline underline-offset-4" href="/en">
					English
				</a>
				<a className="underline underline-offset-4" href="/id">
					Bahasa Indonesia
				</a>
			</nav>
		</div>
	);
}
