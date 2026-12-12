import { useLocaleTranslation } from "~/lib/use-locale-translation";

import { useTheme } from "../providers/ThemeProvider";

export function ThemeToggle() {
	const { t } = useLocaleTranslation();
	const { theme, setThemePreference } = useTheme();

	if (theme === null) {
		return (
			<div
				className="h-9 w-9 rounded-lg border border-zinc-200 dark:border-zinc-800"
				aria-hidden="true"
			/>
		);
	}

	const isDark = theme === "dark";

	return (
		<button
			type="button"
			onClick={() => setThemePreference(isDark ? "light" : "dark")}
			aria-label={isDark ? t("theme.toLight") : t("theme.toDark")}
			title={isDark ? t("theme.toLight") : t("theme.toDark")}
			className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
		>
			{isDark ? (
				<svg
					className="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					strokeWidth={2}
				>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
					/>
				</svg>
			) : (
				<svg
					className="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					strokeWidth={2}
				>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
					/>
				</svg>
			)}
		</button>
	);
}
