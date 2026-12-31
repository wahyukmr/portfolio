const URL_BASE = "https://portfolio.invalid";

function hasControlCharacters(value: string): boolean {
	for (let index = 0; index < value.length; index += 1) {
		const code = value.charCodeAt(index);
		if (code <= 0x1f || code === 0x7f) return true;
	}
	return false;
}
const EXPLICIT_SCHEME = /^[a-z][a-z\d+.-]*:/i;
const RASTER_IMAGE_EXTENSIONS = new Set([
	".avif",
	".gif",
	".jpeg",
	".jpg",
	".png",
	".webp",
]);

function parseUrl(value: string): URL | undefined {
	try {
		return new URL(value, URL_BASE);
	} catch {
		return undefined;
	}
}

function hasEmbeddedCredentials(value: string): boolean {
	const authority = value.match(/^https?:\/\/([^/?#]*)/i)?.[1];
	return authority?.includes("@") ?? false;
}

/**
 * Validate a Markdown link without permitting script, executable-document, or
 * ambiguous network-path URLs. Relative links are retained as authored.
 */
export function getSafeMarkdownLinkHref(value: string): string | undefined {
	const candidate = value.trim();
	if (
		!candidate ||
		hasControlCharacters(candidate) ||
		candidate.includes("\\") ||
		candidate.startsWith("//")
	) {
		return undefined;
	}

	const url = parseUrl(candidate);
	if (
		!url ||
		url.username ||
		url.password ||
		hasEmbeddedCredentials(candidate) ||
		/%0[ad]/i.test(candidate)
	) {
		return undefined;
	}

	if (EXPLICIT_SCHEME.test(candidate)) {
		if (
			/^https?:\/\//i.test(candidate) &&
			["http:", "https:"].includes(url.protocol)
		) {
			return candidate;
		}

		if (/^(?:mailto|tel):/i.test(candidate)) {
			return ["mailto:", "tel:"].includes(url.protocol) ? candidate : undefined;
		}

		return undefined;
	}

	return url.origin === URL_BASE ? candidate : undefined;
}

/**
 * Project metadata links must be absolute HTTP(S) URLs and must not contain
 * credentials, control characters, or browser-ambiguous backslashes.
 */
export function isSafeExternalHttpUrl(value: string): boolean {
	const candidate = value.trim();
	if (
		!candidate ||
		hasControlCharacters(candidate) ||
		candidate.includes("\\") ||
		!/^https?:\/\//i.test(candidate)
	) {
		return false;
	}

	try {
		const url = new URL(candidate);
		return (
			["http:", "https:"].includes(url.protocol) &&
			Boolean(url.hostname) &&
			!url.username &&
			!url.password &&
			!hasEmbeddedCredentials(candidate)
		);
	} catch {
		return false;
	}
}

/**
 * Markdown images are restricted to root-relative, same-origin raster assets.
 * External hosts, data/blob URLs, relative paths, query strings, fragments,
 * path traversal, encoded separators, and non-raster extensions are rejected.
 */
export function getSafeMarkdownImageSrc(value: string): string | undefined {
	const candidate = value.trim();
	if (
		!candidate.startsWith("/") ||
		candidate.startsWith("//") ||
		candidate.includes("\\") ||
		hasControlCharacters(candidate) ||
		candidate.includes("?") ||
		candidate.includes("#") ||
		/%(?!20)/i.test(candidate)
	) {
		return undefined;
	}

	const rawPath = candidate.slice(1);
	const rawSegments = rawPath.split("/");
	if (rawSegments.some((segment) => segment.length === 0)) {
		return undefined;
	}

	for (const rawSegment of rawSegments) {
		let segment: string;
		try {
			segment = decodeURIComponent(rawSegment);
		} catch {
			return undefined;
		}

		if (
			segment === "." ||
			segment === ".." ||
			segment.includes("/") ||
			segment.includes("\\") ||
			hasControlCharacters(segment) ||
			/%(?:2e|2f|5c)/i.test(segment)
		) {
			return undefined;
		}
	}

	const url = parseUrl(candidate);
	if (
		!url ||
		url.origin !== URL_BASE ||
		url.username ||
		url.password ||
		url.search ||
		url.hash
	) {
		return undefined;
	}

	let decodedPath: string;
	try {
		decodedPath = decodeURIComponent(url.pathname);
	} catch {
		return undefined;
	}

	const extension = decodedPath
		.slice(decodedPath.lastIndexOf("."))
		.toLowerCase();
	if (!RASTER_IMAGE_EXTENSIONS.has(extension)) return undefined;

	return url.pathname;
}
