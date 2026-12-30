import { startTransition, useEffect, ViewTransition } from "react";
import { Link, type MetaFunction, useNavigate } from "react-router";

import { resolveInitialLanguage } from "~/lib/locale-config";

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
		startTransition(() => {
			navigate(`/${targetLang}`, { replace: true });
		});
	}, [navigate]);

	return (
		<ViewTransition default="none">
			<div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
				<div
					aria-hidden="true"
					className="h-11 w-11 animate-spin rounded-full border-2 border-slate-300 border-t-pink-600 motion-reduce:animate-none dark:border-slate-700 dark:border-t-pink-400"
				/>
				<p className="text-sm text-slate-600 dark:text-slate-400">
					Choose your language / Pilih bahasa
				</p>
				<nav
					aria-label="Language selection"
					className="flex gap-4 text-sm font-semibold"
				>
					<Link className="underline underline-offset-4" to="/en">
						English
					</Link>
					<Link className="underline underline-offset-4" to="/id">
						Bahasa Indonesia
					</Link>
				</nav>
			</div>
		</ViewTransition>
	);
}
