import { createHash } from "node:crypto";

import { parseHtmlAttributes } from "./html-attributes.mjs";

export const STRICT_TRANSPORT_SECURITY_VALUE = "max-age=31536000";

const INLINE_SCRIPT_PATTERN = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const INLINE_STYLE_PATTERN = /<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi;
const NON_EXECUTABLE_SCRIPT_TYPES = new Set([
	"application/json",
	"application/ld+json",
	"application/manifest+json",
	"text/plain",
]);

function toSha256Source(content) {
	const digest = createHash("sha256").update(content, "utf8").digest("base64");
	return `'sha256-${digest}'`;
}

/**
 * Validate the deliberately host-only HSTS policy used by this static site.
 * Subdomain and preload directives are excluded until their wider operational
 * requirements have been reviewed separately.
 */
export function validateStrictTransportSecurity(value) {
	if (typeof value !== "string" || !value.trim()) {
		return {
			valid: false,
			errors: ["Strict-Transport-Security must be present and non-empty."],
		};
	}

	const directives = value.split(";").map((directive) => directive.trim());
	if (directives.length !== 1 || !/^max-age=\d+$/i.test(directives[0])) {
		return {
			valid: false,
			errors: [
				`Strict-Transport-Security must contain only ${STRICT_TRANSPORT_SECURITY_VALUE}.`,
			],
		};
	}

	const maxAge = Number(directives[0].slice(directives[0].indexOf("=") + 1));
	if (maxAge !== 31_536_000) {
		return {
			valid: false,
			errors: [
				`Strict-Transport-Security max-age must be 31536000 seconds, received ${maxAge}.`,
			],
		};
	}

	return { valid: true, errors: [] };
}

function collectInlineHashes(html, pattern, isEligible) {
	const hashes = new Set();

	for (const match of html.matchAll(pattern)) {
		const attributes = parseHtmlAttributes(match[1]);
		const content = match[2];
		if (!isEligible(attributes) || !content.trim()) continue;
		hashes.add(toSha256Source(content));
	}

	return [...hashes].sort();
}

/**
 * Collect CSP hash sources for inline executable scripts. External scripts are
 * authorized by the same-origin source expression and do not need a hash.
 * JSON-LD and other inert data blocks are deliberately excluded.
 */
export function collectInlineScriptHashes(html) {
	return collectInlineHashes(html, INLINE_SCRIPT_PATTERN, (attributes) => {
		if (Object.hasOwn(attributes, "src")) return false;
		const type = (attributes.type ?? "").split(";", 1)[0].trim().toLowerCase();
		return !NON_EXECUTABLE_SCRIPT_TYPES.has(type);
	});
}

/** Collect CSP hash sources for inline style elements. */
export function collectInlineStyleHashes(html) {
	return collectInlineHashes(
		html,
		INLINE_STYLE_PATTERN,
		(attributes) => !Object.hasOwn(attributes, "src"),
	);
}

/**
 * Build a strict CSP for one generated HTML document.
 *
 * @param {{ scriptHashes?: string[], styleHashes?: string[] }} [options={}]
 *   SHA-256 source expressions collected from that document's inline content.
 */
export function buildContentSecurityPolicy({
	scriptHashes = [],
	styleHashes = [],
} = {}) {
	const normalizedScriptHashes = [...new Set(scriptHashes)].sort();
	const normalizedStyleHashes = [...new Set(styleHashes)].sort();

	const directives = [
		["default-src", ["'self'"]],
		["base-uri", ["'self'"]],
		["object-src", ["'none'"]],
		["frame-ancestors", ["'none'"]],
		["form-action", ["'self'"]],
		// The local Nexus Operator GLB requires EXT_meshopt_compression. Three.js
		// decodes it with MeshoptDecoder, which compiles WebAssembly at runtime.
		// wasm-unsafe-eval permits WebAssembly only; it does not enable JS eval().
		["script-src", ["'self'", "'wasm-unsafe-eval'", ...normalizedScriptHashes]],
		["script-src-attr", ["'none'"]],
		["style-src", ["'self'"]],
		["style-src-elem", ["'self'", ...normalizedStyleHashes]],
		// React style props and the persistent WebGL anchor write inline style
		// attributes at runtime. Keep this exception isolated to style attrs;
		// script-src remains hash-based and does not allow unsafe-inline.
		["style-src-attr", ["'unsafe-inline'"]],
		["img-src", ["'self'", "blob:"]],
		["font-src", ["'self'", "data:"]],
		["connect-src", ["'self'"]],
		["manifest-src", ["'self'"]],
		["worker-src", ["'self'"]],
		["frame-src", ["'none'"]],
	];

	return directives
		.map(([name, sources]) => `${name} ${sources.join(" ")}`)
		.join("; ");
}

export function parseContentSecurityPolicy(policy) {
	if (typeof policy !== "string" || !policy.trim()) {
		throw new TypeError("Content-Security-Policy must be a non-empty string.");
	}

	const directives = new Map();
	for (const rawDirective of policy.split(";")) {
		const tokens = rawDirective.trim().split(/\s+/).filter(Boolean);
		if (tokens.length === 0) continue;

		const [name, ...sources] = tokens;
		const normalizedName = name.toLowerCase();
		if (!/^[a-z][a-z0-9-]*$/.test(normalizedName)) {
			throw new TypeError(`Invalid CSP directive name: ${name}`);
		}
		if (directives.has(normalizedName)) {
			throw new TypeError(`Duplicate CSP directive: ${normalizedName}`);
		}
		directives.set(normalizedName, sources);
	}

	return directives;
}

export function validateContentSecurityPolicy(
	policy,
	{ expectedScriptHashes, expectedStyleHashes } = {},
) {
	const errors = [];
	let directives;

	try {
		directives = parseContentSecurityPolicy(policy);
	} catch (error) {
		return {
			valid: false,
			errors: [error instanceof Error ? error.message : String(error)],
			directives: new Map(),
		};
	}

	const requiredSources = {
		"default-src": ["'self'"],
		"base-uri": ["'self'"],
		"object-src": ["'none'"],
		"frame-ancestors": ["'none'"],
		"form-action": ["'self'"],
		"script-src-attr": ["'none'"],
		"style-src": ["'self'"],
		"style-src-attr": ["'unsafe-inline'"],
		"img-src": ["'self'", "blob:"],
		"font-src": ["'self'", "data:"],
		"connect-src": ["'self'"],
		"manifest-src": ["'self'"],
		"frame-src": ["'none'"],
	};

	for (const [name, sources] of Object.entries(requiredSources)) {
		const actual = directives.get(name) ?? [];
		for (const source of sources) {
			if (!actual.includes(source)) {
				errors.push(`${name} must include ${source}.`);
			}
		}
		if (actual.some((source) => !sources.includes(source))) {
			errors.push(`${name} contains an unapproved source expression.`);
		}
	}

	const exactSourceDirectives = {
		"default-src": ["'self'"],
		"base-uri": ["'self'"],
		"object-src": ["'none'"],
		"frame-ancestors": ["'none'"],
		"form-action": ["'self'"],
		"script-src-attr": ["'none'"],
		"style-src": ["'self'"],
		"style-src-attr": ["'unsafe-inline'"],
		"img-src": ["'self'", "blob:"],
		"font-src": ["'self'", "data:"],
		"connect-src": ["'self'"],
		"manifest-src": ["'self'"],
		"worker-src": ["'self'"],
		"frame-src": ["'none'"],
	};
	for (const [name, expected] of Object.entries(exactSourceDirectives)) {
		const actual = directives.get(name) ?? [];
		if (actual.slice().sort().join(" ") !== expected.slice().sort().join(" ")) {
			errors.push(`${name} must contain only its approved source expressions.`);
		}
	}

	const scriptSources = directives.get("script-src") ?? [];
	const isSha256Source = (source) =>
		/^'sha256-[A-Za-z0-9+/]{43}='$/.test(source);
	if (!scriptSources.includes("'self'")) {
		errors.push("script-src must include 'self'.");
	}
	if (!scriptSources.includes("'wasm-unsafe-eval'")) {
		errors.push(
			"script-src must include 'wasm-unsafe-eval' for the Meshopt WebAssembly decoder.",
		);
	}
	const approvedScriptSources = new Set(["'self'", "'wasm-unsafe-eval'"]);
	if (
		scriptSources.some(
			(source) => !approvedScriptSources.has(source) && !isSha256Source(source),
		)
	) {
		errors.push(
			"script-src contains a source outside 'self', " +
				"'wasm-unsafe-eval' and SHA-256 hashes.",
		);
	}

	const scriptElementSources = directives.get("script-src-elem");
	if (scriptElementSources) {
		if (
			!scriptElementSources.includes("'self'") ||
			!scriptElementSources.some(isSha256Source) ||
			scriptElementSources.some(
				(source) => source !== "'self'" && !isSha256Source(source),
			)
		) {
			errors.push(
				"script-src-elem must be limited to 'self' and SHA-256 hashes.",
			);
		}
	}

	for (const [name, sources] of directives) {
		if (sources.includes("'wasm-unsafe-eval'") && name !== "script-src") {
			errors.push("'wasm-unsafe-eval' is only permitted in script-src.");
		}
		if (sources.some((source) => source.includes("*"))) {
			errors.push(`${name} must not contain wildcard sources.`);
		}
		if (sources.includes("'unsafe-eval'")) {
			errors.push(`${name} must not include 'unsafe-eval'.`);
		}
		if (sources.includes("'unsafe-inline'") && name !== "style-src-attr") {
			errors.push(`${name} must not include 'unsafe-inline'.`);
		}
	}

	const styleElementSources = directives.get("style-src-elem") ?? [];
	if (!styleElementSources.includes("'self'")) {
		errors.push("style-src-elem must include 'self'.");
	}
	if (
		styleElementSources.some(
			(source) => source !== "'self'" && !isSha256Source(source),
		)
	) {
		errors.push("style-src-elem must be limited to 'self' and SHA-256 hashes.");
	}

	for (const [directiveName, expected] of [
		["script-src", expectedScriptHashes],
		["style-src-elem", expectedStyleHashes],
	]) {
		if (expected === undefined) continue;
		const actualHashes = (directives.get(directiveName) ?? []).filter(
			(source) => source.startsWith("'sha256-"),
		);
		const expectedHashes = [...new Set(expected)].sort();
		if (actualHashes.sort().join("\n") !== expectedHashes.join("\n")) {
			errors.push(
				`${directiveName} hashes do not match the current prerendered HTML.`,
			);
		}
	}

	return { valid: errors.length === 0, errors, directives };
}

/**
 * Parse the small, deterministic subset of Netlify's _headers syntax emitted
 * by this project. Header blocks must not contain duplicate header names.
 */
export function parseNetlifyHeadersFile(source) {
	if (typeof source !== "string") {
		throw new TypeError("Netlify _headers content must be a string.");
	}

	const rules = new Map();
	let currentPath;

	for (const [index, rawLine] of source.split(/\r?\n/).entries()) {
		if (!rawLine.trim() || rawLine.trimStart().startsWith("#")) continue;

		if (!/^\s/.test(rawLine)) {
			const pathname = rawLine.trim();
			if (!pathname.startsWith("/")) {
				throw new TypeError(
					`Invalid Netlify header path at line ${index + 1}.`,
				);
			}
			if (rules.has(pathname)) {
				throw new TypeError(`Duplicate Netlify header path: ${pathname}`);
			}
			currentPath = pathname;
			rules.set(currentPath, {});
			continue;
		}

		if (!currentPath) {
			throw new TypeError(
				`Netlify header has no preceding path at line ${index + 1}.`,
			);
		}

		const separator = rawLine.indexOf(":");
		if (separator <= 0) {
			throw new TypeError(`Invalid Netlify header at line ${index + 1}.`);
		}
		const name = rawLine.slice(0, separator).trim().toLowerCase();
		const value = rawLine.slice(separator + 1).trim();
		const headers = rules.get(currentPath);
		if (!/^[a-z0-9-]+$/.test(name) || !value) {
			throw new TypeError(`Invalid Netlify header at line ${index + 1}.`);
		}
		if (Object.hasOwn(headers, name)) {
			throw new TypeError(`Duplicate ${name} header for ${currentPath}.`);
		}
		headers[name] = value;
	}

	return rules;
}

export function getNetlifyPathsForHtml(relativePath) {
	if (typeof relativePath !== "string" || !relativePath.trim()) {
		throw new TypeError("HTML relative path must be a non-empty string.");
	}

	const normalized = relativePath.replaceAll("\\", "/");
	const segments = normalized.split("/");
	if (
		normalized.startsWith("/") ||
		segments.some((segment) => !segment || segment === "." || segment === "..")
	) {
		throw new TypeError(`Invalid HTML relative path: ${relativePath}`);
	}

	if (normalized === "index.html") return ["/", "/index.html"];
	if (normalized.endsWith("/index.html")) {
		const directoryPath = `/${normalized.slice(0, -"/index.html".length)}`;
		return [directoryPath, `${directoryPath}/`, `/${normalized}`];
	}

	return [`/${normalized}`];
}

export function createNetlifyHeadersFile({ documentPolicies, fallbackPolicy }) {
	if (!Array.isArray(documentPolicies) || documentPolicies.length === 0) {
		throw new TypeError("At least one document-specific CSP rule is required.");
	}
	if (typeof fallbackPolicy !== "string" || !fallbackPolicy.trim()) {
		throw new TypeError("A fallback Content-Security-Policy is required.");
	}

	const baselineHeaders = [
		["X-Content-Type-Options", "nosniff"],
		["Referrer-Policy", "strict-origin-when-cross-origin"],
		["X-Frame-Options", "DENY"],
		["Permissions-Policy", "camera=(), microphone=(), geolocation=()"],
		["Strict-Transport-Security", STRICT_TRANSPORT_SECURITY_VALUE],
	];
	const routes = new Map();

	for (const documentPolicy of documentPolicies) {
		const routePath = documentPolicy?.path;
		const contentSecurityPolicy = documentPolicy?.contentSecurityPolicy;
		if (
			typeof routePath !== "string" ||
			(routePath !== "/" &&
				!/^\/[A-Za-z0-9._~-]+(?:\/[A-Za-z0-9._~-]+)*\/?$/.test(routePath)) ||
			routePath
				.split("/")
				.some((segment) => segment === "." || segment === "..") ||
			typeof contentSecurityPolicy !== "string" ||
			!contentSecurityPolicy.trim()
		) {
			throw new TypeError("Invalid document-specific Netlify header rule.");
		}
		const validation = validateContentSecurityPolicy(contentSecurityPolicy);
		if (!validation.valid) {
			throw new TypeError(
				`Invalid CSP for ${routePath}: ${validation.errors.join("; ")}`,
			);
		}
		if (routes.has(routePath)) {
			throw new TypeError(`Duplicate document header path: ${routePath}`);
		}
		routes.set(routePath, contentSecurityPolicy);
	}

	const fallbackValidation = validateContentSecurityPolicy(fallbackPolicy);
	if (!fallbackValidation.valid) {
		throw new TypeError(
			`Invalid fallback CSP: ${fallbackValidation.errors.join("; ")}`,
		);
	}

	if (!routes.has("/404.html")) {
		throw new TypeError(
			"Document-specific header rules must include /404.html.",
		);
	}
	if (routes.get("/404.html") !== fallbackPolicy) {
		throw new TypeError(
			"The fallback CSP must match the /404.html document CSP.",
		);
	}

	const blocks = [];
	const orderedRoutes = [...routes.entries()].sort(([left], [right]) =>
		left.localeCompare(right),
	);

	for (const [pathname, contentSecurityPolicy] of orderedRoutes) {
		const headers = [
			...baselineHeaders,
			["Content-Security-Policy", contentSecurityPolicy],
		];
		if (pathname === "/404.html") {
			headers.push(
				["Cache-Control", "no-cache"],
				["X-Robots-Tag", "noindex, nofollow"],
			);
		}
		blocks.push(
			[pathname, ...headers.map(([name, value]) => `  ${name}: ${value}`)].join(
				"\n",
			),
		);
	}

	// Netlify applies the first matching _headers rule. Keep every exact route
	// before the final catch-all; the catch-all uses the 404 CSP for unknown URLs.
	const fallbackHeaders = [
		...baselineHeaders,
		["Content-Security-Policy", fallbackPolicy],
	];
	blocks.push(
		[
			"/*",
			...fallbackHeaders.map(([name, value]) => `  ${name}: ${value}`),
		].join("\n"),
	);

	return `${blocks.join("\n\n")}\n`;
}
