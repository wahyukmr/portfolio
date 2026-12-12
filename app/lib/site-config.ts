export const SUPPORTED_LANGS = ["en", "id"] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

export const DEFAULT_LANG: SupportedLang = "en";
export const PRODUCTION_SITE_URL = "https://wahyukmr.netlify.app";

export function isSupportedLang(value?: string): value is SupportedLang {
	return Boolean(value && SUPPORTED_LANGS.includes(value as SupportedLang));
}

export function normalizeSiteUrl(value?: string): string | undefined {
	const candidate = value?.trim();
	if (!candidate) return undefined;

	let parsed: URL;
	try {
		parsed = new URL(candidate);
	} catch {
		throw new Error(
			`Invalid site URL: "${candidate}". Use an absolute HTTPS origin, for example https://example.com.`,
		);
	}

	const isLocalHttp =
		parsed.protocol === "http:" &&
		(parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");

	if (parsed.protocol !== "https:" && !isLocalHttp) {
		throw new Error(
			`Invalid site URL protocol: "${parsed.protocol}". Production site URLs must use HTTPS.`,
		);
	}

	if (
		parsed.username ||
		parsed.password ||
		parsed.search ||
		parsed.hash ||
		(parsed.pathname !== "/" && parsed.pathname !== "")
	) {
		throw new Error(
			"Site URL must be an origin without credentials, path, query parameters, or a hash.",
		);
	}

	return parsed.origin;
}

export function resolveSiteUrl(options: {
	isNetlifyBuild: boolean;
	netlifyUrl?: string | null;
	localUrl?: string | null;
}): string {
	const configuredUrl = options.isNetlifyBuild
		? (options.netlifyUrl ?? undefined)
		: options.localUrl?.trim() || PRODUCTION_SITE_URL;
	const normalizedUrl = normalizeSiteUrl(configuredUrl);

	if (!normalizedUrl) {
		throw new Error(
			"A canonical site origin is required. Configure Netlify's URL or use the confirmed production origin.",
		);
	}

	if (options.isNetlifyBuild && normalizedUrl !== PRODUCTION_SITE_URL) {
		throw new Error(
			`Netlify primary URL mismatch. Expected ${PRODUCTION_SITE_URL}, received ${normalizedUrl}. Update PRODUCTION_SITE_URL only after the production domain changes.`,
		);
	}

	return normalizedUrl;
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
