export const SUPPORTED_LANGS = ["en", "id"] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

export const DEFAULT_LANG: SupportedLang = "en";

/**
 * Content route policy: every published translation shares one slug/path suffix.
 * If localized slugs are introduced, replace path-preserving translation with
 * a generated per-entry locale-alternate registry used by navigation and SEO.
 */
export const LOCALE_PATH_POLICY = "locale-invariant-slugs" as const;

export function isSupportedLang(value?: string): value is SupportedLang {
	return Boolean(value && SUPPORTED_LANGS.includes(value as SupportedLang));
}

export function resolveInitialLanguage(
	preferredLanguage?: string | null,
	browserLanguage?: string | null,
): SupportedLang {
	if (preferredLanguage && isSupportedLang(preferredLanguage)) {
		return preferredLanguage;
	}

	if (browserLanguage) {
		return browserLanguage.toLowerCase().startsWith("id") ? "id" : "en";
	}

	return DEFAULT_LANG;
}

/**
 * The current content policy uses one locale-invariant slug for all published
 * translations. Content discovery rejects entries without a complete locale
 * pair, so this resolver can safely preserve the path suffix when switching.
 */
export function localizePathname(
	pathname: string,
	targetLanguage: SupportedLang,
): string {
	const segments = pathname.split("/").filter(Boolean);
	if (segments.length === 0) return `/${targetLanguage}`;

	if (isSupportedLang(segments[0])) {
		segments.shift();
	}

	return `/${targetLanguage}${segments.length ? `/${segments.join("/")}` : ""}`;
}

export function getLocalizedPathAlternates(pathname: string) {
	return {
		en: localizePathname(pathname, "en"),
		id: localizePathname(pathname, "id"),
		xDefault: localizePathname(pathname, DEFAULT_LANG),
	};
}
