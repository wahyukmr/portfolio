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

export function expectedSocialImagePath(routePath) {
	if (routePath.endsWith("/projects/cooknify")) {
		return "/social/cooknify-case-study-v1.jpg";
	}
	if (routePath.endsWith("/projects/ecommerce-analytics-dashboard")) {
		return "/social/ecommerce-analytics-dashboard-case-study-v1.jpg";
	}
	return "/social/rose-signal-v1.png";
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
