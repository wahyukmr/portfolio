import { Moon, Sun } from "lucide-react";

import { useLocaleTranslation } from "~/lib/use-locale-translation";

import { useTheme } from "../providers/ThemeProvider";

export function ThemeToggle() {
	const { t } = useLocaleTranslation("common");
	const { theme, setThemePreference } = useTheme();

	if (theme === null) {
		return (
			<div
				className="h-11 w-11 rounded-full border border-slate-200/80 dark:border-slate-700/80"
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
			className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-slate-200/80 bg-white/65 text-slate-700 transition duration-200 focus-visible:outline-offset-4 active:scale-[0.97] md:hover:-translate-y-0.5 md:hover:border-pink-600/40 md:hover:bg-pink-50 md:hover:text-pink-800 dark:border-slate-700/80 dark:bg-slate-900/55 dark:text-slate-300 dark:md:hover:border-pink-400/40 dark:md:hover:bg-pink-400/10 dark:md:hover:text-pink-200"
		>
			{isDark ? (
				<Sun aria-hidden="true" size={17} strokeWidth={1.9} />
			) : (
				<Moon aria-hidden="true" size={17} strokeWidth={1.9} />
			)}
		</button>
	);
}
