import { parseHtmlAttributes } from "./html-attributes.mjs";

const XML_ENTITIES = Object.freeze({
	amp: "&",
	apos: "'",
	gt: ">",
	lt: "<",
	quot: '"',
});

/**
 * Parse and validate the origin supplied to the deployment HTTP verifier.
 * Help handling stays in the CLI so this function remains side-effect free.
 */
/** @param {readonly string[]} args */
export function resolveDeploymentOrigin(args) {
	const urlIndex = args.indexOf("--url");
	const rawUrl = urlIndex >= 0 ? args[urlIndex + 1] : undefined;

	if (!rawUrl) {
		throw new Error("A deployment URL is required through --url.");
	}

	let parsed;
	try {
		if (rawUrl.trim() !== rawUrl || rawUrl.includes("\\")) {
			throw new Error("Whitespace and backslashes are not allowed.");
		}
		parsed = new URL(rawUrl);
	} catch {
		throw new Error(`Invalid deployment URL: ${rawUrl}`);
	}

	const rawPath = rawUrl.match(/^[a-z][a-z\d+.-]*:\/\/[^/?#]+([^?#]*)/i)?.[1];
	if (
		rawPath === undefined ||
		(rawPath !== "" && rawPath !== "/") ||
		(parsed.protocol !== "https:" &&
			!(
				parsed.protocol === "http:" &&
				["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)
			)) ||
		parsed.username ||
		parsed.password ||
		parsed.pathname !== "/" ||
		rawUrl.includes("?") ||
		rawUrl.includes("#")
	) {
		throw new Error(
			"Use an HTTPS deployment origin (or HTTP localhost for a local test) " +
				"without credentials, path, query, or hash.",
		);
	}

	return parsed.origin;
}

/** Decode XML's five predefined entities once, without double-decoding. */
export function decodeXml(value) {
	return value.replace(
		/&(amp|apos|gt|lt|quot);/g,
		(_entity, name) => XML_ENTITIES[name],
	);
}

/** Return the sole JSON-LD payload when the document contains exactly one. */
export function parseJsonLd(html) {
	const scripts = [];
	for (const match of html.matchAll(
		/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
	)) {
		const attributes = parseHtmlAttributes(`<script${match[1]}>`);
		if (attributes.type?.toLowerCase() === "application/ld+json") {
			scripts.push(match[2]);
		}
	}

	if (scripts.length !== 1) return undefined;
	try {
		return JSON.parse(scripts[0]);
	} catch {
		return undefined;
	}
}

/**
 * Validate Netlify's platform-level HTTP-to-HTTPS redirect without following
 * it. The request path and query must be preserved on the same host.
 */
export function validateHttpToHttpsRedirect({
	status,
	location,
	expectedHttpsUrl,
}) {
	const errors = [];
	const redirectStatuses = new Set([301, 302, 307, 308]);

	if (!redirectStatuses.has(status)) {
		errors.push(`Expected an HTTP redirect status, received ${status}.`);
	}
	if (typeof location !== "string" || !location.trim()) {
		errors.push("The HTTP response must include a Location header.");
		return { valid: false, errors };
	}

	let expected;
	let actual;
	try {
		expected = new URL(expectedHttpsUrl);
		actual = new URL(location);
	} catch {
		errors.push("The expected HTTPS URL or redirect Location is invalid.");
		return { valid: false, errors };
	}

	if (expected.protocol !== "https:") {
		errors.push("The expected redirect target must use HTTPS.");
	}
	if (actual.protocol !== "https:") {
		errors.push("HTTP traffic must be redirected to HTTPS.");
	}
	if (actual.origin !== expected.origin) {
		errors.push("The HTTPS redirect must preserve the deployment hostname.");
	}
	if (
		actual.pathname !== expected.pathname ||
		actual.search !== expected.search
	) {
		errors.push(
			"The HTTPS redirect must preserve the requested path and query.",
		);
	}
	if (actual.username || actual.password || actual.hash) {
		errors.push(
			"The HTTPS redirect must not introduce credentials or a fragment.",
		);
	}

	return { valid: errors.length === 0, errors };
}
