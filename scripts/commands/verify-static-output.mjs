import assert from "node:assert/strict";
import {
	existsSync,
	readdirSync,
	readFileSync,
	realpathSync,
	statSync,
} from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { loadEnv } from "vite";

import { getProjectSocialCard } from "../../app/features/projects/seo/social-cards.ts";
import { getSafeMarkdownImageSrc } from "../../app/lib/content/url-policy.ts";
import { DEFAULT_SOCIAL_IMAGE } from "../../app/lib/seo.ts";
import { resolveSiteUrl } from "../../app/lib/site-config.ts";
import { getHtmlTagAttributes } from "../lib/html-attributes.mjs";
import {
	collectInlineScriptHashes,
	collectInlineStyleHashes,
	getNetlifyPathsForHtml,
	parseNetlifyHeadersFile,
	validateContentSecurityPolicy,
	validateStrictTransportSecurity,
} from "../lib/security-policy.mjs";

const root = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const outputDir = path.join(root, "build", "client");
const projectsDir = path.join(root, "app", "content", "projects");
const buildEnv = loadEnv("production", root, "VITE_");
const localSiteUrl =
	process.env.VITE_SITE_URL?.trim() || buildEnv.VITE_SITE_URL;
const expectedSiteOrigin = resolveSiteUrl({
	isNetlifyBuild: process.env.NETLIFY === "true",
	netlifyUrl: process.env.URL,
	localUrl: localSiteUrl,
});

function outputFileForRoute(routePath) {
	const segments = routePath.split("/").filter(Boolean);
	return path.join(outputDir, ...segments, "index.html");
}

function isPathInside(parentPath, candidatePath) {
	const relativePath = path.relative(parentPath, candidatePath);
	return (
		relativePath !== "" &&
		relativePath !== ".." &&
		!relativePath.startsWith(`..${path.sep}`) &&
		!path.isAbsolute(relativePath)
	);
}

function decodeHtmlAttribute(value) {
	return value.replace(/&(amp|quot|#39|lt|gt);/g, (entity) => {
		const entities = {
			"&amp;": "&",
			"&quot;": '"',
			"&#39;": "'",
			"&lt;": "<",
			"&gt;": ">",
		};
		return entities[entity] ?? entity;
	});
}

function assertLocalImageAsset(source, htmlPath) {
	const decodedSource = decodeHtmlAttribute(source);
	const safeSource = getSafeMarkdownImageSrc(decodedSource);
	assert.ok(
		safeSource,
		`Prerendered images must use root-relative same-origin raster assets without query strings or fragments: ${source} (${htmlPath})`,
	);

	const imageUrl = new URL(safeSource, expectedSiteOrigin);
	const decodedPath = decodeURIComponent(imageUrl.pathname);
	const imagePath = path.resolve(outputDir, `.${decodedPath}`);
	assert.ok(
		isPathInside(outputDir, imagePath),
		`Prerendered image escapes the published output directory: ${source} (${htmlPath})`,
	);
	assert.ok(
		existsSync(imagePath) && statSync(imagePath).isFile(),
		`Prerendered image asset is missing or not a regular file: ${source} (${htmlPath})`,
	);

	const realOutputDirectory = realpathSync(outputDir);
	const realImagePath = realpathSync(imagePath);
	assert.ok(
		isPathInside(realOutputDirectory, realImagePath),
		`Prerendered image resolves outside the published output directory: ${source} (${htmlPath})`,
	);
}

function readOutputFile(filePath, description) {
	assert.ok(existsSync(filePath), `${description} is missing: ${filePath}`);
	return readFileSync(filePath, "utf8");
}

function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertRobotsDirective(html, expected, description) {
	const directives = Array.from(
		html.matchAll(/<meta\s+name="robots"\s+content="([^"]+)"\s*\/?>/gi),
		(match) => match[1],
	);

	assert.deepEqual(
		directives,
		[expected],
		`${description} must contain exactly one robots directive: ${expected}.`,
	);
}

function readRasterDimensions(bytes, imagePath) {
	if (imagePath.endsWith(".png")) {
		assert.ok(bytes.length >= 24, `PNG is truncated: ${imagePath}.`);
		return {
			width: bytes.readUInt32BE(16),
			height: bytes.readUInt32BE(20),
		};
	}

	const startOfFrameMarkers = new Set([
		0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce,
		0xcf,
	]);
	let offset = 2;
	while (offset < bytes.length) {
		if (bytes[offset] !== 0xff) {
			offset += 1;
			continue;
		}

		while (bytes[offset] === 0xff) offset += 1;
		const marker = bytes[offset];
		offset += 1;
		if (
			marker === 0xd8 ||
			marker === 0xd9 ||
			marker === 0x01 ||
			(marker >= 0xd0 && marker <= 0xd7)
		) {
			continue;
		}

		assert.ok(offset + 1 < bytes.length, `JPEG is truncated: ${imagePath}.`);
		const segmentLength = bytes.readUInt16BE(offset);
		assert.ok(segmentLength >= 2, `JPEG segment is invalid: ${imagePath}.`);
		assert.ok(
			offset + segmentLength <= bytes.length,
			`JPEG segment exceeds file bounds: ${imagePath}.`,
		);

		if (startOfFrameMarkers.has(marker)) {
			assert.ok(segmentLength >= 7, `JPEG frame is invalid: ${imagePath}.`);
			return {
				height: bytes.readUInt16BE(offset + 3),
				width: bytes.readUInt16BE(offset + 5),
			};
		}

		offset += segmentLength;
	}

	throw new Error(`Could not read raster dimensions for ${imagePath}.`);
}

function expectedSocialImageForRoute(routePath) {
	const match = routePath.match(/^\/(en|id)\/projects\/([^/]+)$/);
	if (!match) return DEFAULT_SOCIAL_IMAGE;
	return getProjectSocialCard(match[2], match[1])?.path ?? DEFAULT_SOCIAL_IMAGE;
}

assert.ok(
	existsSync(outputDir),
	`Build output directory is missing: ${outputDir}`,
);

const staticRoutes = [
	"/",
	"/en",
	"/en/about",
	"/en/projects",
	"/id",
	"/id/about",
	"/id/projects",
];

const projectSlugs = readdirSync(projectsDir, { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name)
	.sort();

assert.ok(
	projectSlugs.length > 0,
	"No project content directories were found.",
);

for (const slug of projectSlugs) {
	for (const lang of ["en", "id"]) {
		const markdownPath = path.join(projectsDir, slug, `${lang}.md`);
		assert.ok(
			existsSync(markdownPath),
			`Missing ${lang}.md for project ${slug}.`,
		);
		staticRoutes.push(`/${lang}/projects/${slug}`);
	}
}

for (const routePath of staticRoutes) {
	const html = readOutputFile(
		outputFileForRoute(routePath),
		`Prerendered route ${routePath}`,
	);
	assertRobotsDirective(
		html,
		routePath === "/" ? "noindex, nofollow" : "index, follow",
		`Prerendered route ${routePath}`,
	);
	assert.doesNotMatch(
		html,
		/<meta\s+name="googlebot"\s+content="notranslate"/i,
		`Prerendered route ${routePath} must not disable translated search results.`,
	);
}

const rootHtml = readOutputFile(
	path.join(outputDir, "index.html"),
	"Prerendered root document",
);
const rootHead = rootHtml.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
const googleVerificationTags = getHtmlTagAttributes(rootHead, "meta").filter(
	(attributes) => attributes.name === "google-site-verification",
);
assert.deepEqual(
	googleVerificationTags,
	[
		{
			name: "google-site-verification",
			content: "0Q18gPj0in3QgprFJlzBh9Up5boSopBIOaZM44GqtC8",
		},
	],
	"The root document head must contain the owner-provided Google verification tag exactly once.",
);
assert.match(
	rootHtml,
	/noindex/i,
	"The root language redirect must not be indexed.",
);
assert.match(
	rootHtml,
	/href="\/en"/,
	"The root document must include an English link.",
);
assert.match(
	rootHtml,
	/href="\/id"/,
	"The root document must include an Indonesian link.",
);
assert.doesNotMatch(
	rootHtml,
	/<meta\s+name="googlebot"\s+content="notranslate"/i,
	"The root document must not disable translated search results.",
);

// In SPA mode, route logic is loaded from a Vite bundle rather than inlined
// into the prerendered HTML. Verify the actual route asset instead of searching
// the HTML document for implementation details.
const redirectBundlePath = rootHtml.match(
	/(?:href|src)="(\/assets\/[^" ]*redirect-home[^" ]*\.js)"/,
)?.[1];
assert.ok(
	redirectBundlePath,
	"The root document must load the redirect-home route module.",
);
const redirectBundle = readOutputFile(
	path.join(outputDir, redirectBundlePath.replace(/^\/+/, "")),
	"Root redirect route bundle",
);
assert.match(
	redirectBundle,
	/preferred_lang/,
	"The root redirect bundle must check the stored locale.",
);
assert.match(
	redirectBundle,
	/navigator\.language/,
	"The root redirect bundle must check the browser language.",
);

const notFoundHtml = readOutputFile(
	path.join(outputDir, "404.html"),
	"Static custom 404 page",
);
assert.ok(
	existsSync(path.join(root, "public", "favicon-96x96.png")),
	"The configured PNG favicon must exist in public/.",
);
assert.ok(
	existsSync(path.join(outputDir, "favicon-96x96.png")),
	"The configured PNG favicon must be copied to the static output.",
);
assert.equal(
	existsSync(path.join(root, "public", "favicon.svg")),
	false,
	"The oversized embedded-raster SVG favicon must stay removed.",
);
assert.equal(
	existsSync(path.join(outputDir, "favicon.svg")),
	false,
	"The removed SVG favicon must not be published in the static output.",
);
assert.match(notFoundHtml, /noindex/i, "The static 404 page must be noindex.");
assert.match(
	notFoundHtml,
	/preferred_lang/,
	"The 404 page should respect the stored locale.",
);
assertRobotsDirective(
	notFoundHtml,
	"noindex, nofollow",
	"Static custom 404 page",
);
assert.match(
	notFoundHtml,
	/localStorage\.getItem\("theme"\)/,
	"The 404 page should respect the stored theme.",
);
assert.match(
	notFoundHtml,
	/favicon-96x96\.png/,
	"The static 404 page must use an existing PNG favicon.",
);
assert.doesNotMatch(
	notFoundHtml,
	/favicon\.svg/,
	"The static 404 page must not reference the removed oversized SVG favicon.",
);
assert.match(
	notFoundHtml,
	/<link\b[^>]*href="\/404\.css"/i,
	"The static 404 page must use an external stylesheet compatible with a strict style policy.",
);
assert.ok(
	existsSync(path.join(outputDir, "404.css")),
	"The static 404 stylesheet must be copied into the publish directory.",
);
assert.doesNotMatch(
	notFoundHtml,
	/<style\b/i,
	"The static 404 page must not contain an un-hashed inline style block.",
);

const assetsDirectory = path.join(outputDir, "assets");
const clientJavaScript = readdirSync(assetsDirectory)
	.filter((fileName) => fileName.endsWith(".js"))
	.map((fileName) => readFileSync(path.join(assetsDirectory, fileName), "utf8"))
	.join("\n");
assert.doesNotMatch(
	clientJavaScript,
	/Invalid project metadata in|Invalid YAML frontmatter in|parseDocument|ZodError|marked\.parse|Marked\.Renderer/,
	"YAML parsing and project schema validation must stay out of client JavaScript bundles.",
);
assert.doesNotMatch(
	notFoundHtml,
	/<meta\s+name="googlebot"\s+content="notranslate"/i,
	"The static 404 page must not disable translated search results.",
);

const netlifyConfig = readFileSync(path.join(root, "netlify.toml"), "utf8");
assert.doesNotMatch(
	netlifyConfig,
	/from\s*=\s*["']\/\*["'][\s\S]*?status\s*=\s*200/i,
	"A catch-all HTTP 200 rewrite conflicts with the static 404 strategy.",
);
assert.match(
	netlifyConfig,
	/from\s*=\s*["']\/__spa-fallback\.html["'][\s\S]*?status\s*=\s*404/i,
	"The generated SPA fallback must not be served as a public success response.",
);
assert.doesNotMatch(
	netlifyConfig,
	/Content-Security-Policy/i,
	"CSP must be generated from the exact prerendered HTML instead of duplicated in netlify.toml.",
);
const headersPath = path.join(outputDir, "_headers");
assert.ok(
	existsSync(headersPath),
	"Generated Netlify _headers is required before static verification.",
);
const generatedHeadersSource = readFileSync(headersPath, "utf8");
const headerRules = parseNetlifyHeadersFile(generatedHeadersSource);
const globalHeaders = headerRules.get("/*");
assert.ok(globalHeaders, "Netlify _headers must include a global /* rule.");
assert.equal(globalHeaders["x-content-type-options"], "nosniff");
assert.equal(
	globalHeaders["referrer-policy"],
	"strict-origin-when-cross-origin",
);
assert.equal(globalHeaders["x-frame-options"], "DENY");
assert.match(
	globalHeaders["permissions-policy"] ?? "",
	/camera=\(\).*microphone=\(\).*geolocation=\(\)/,
);
const globalHstsValidation = validateStrictTransportSecurity(
	globalHeaders["strict-transport-security"],
);
assert.ok(
	globalHstsValidation.valid,
	`Global HSTS policy is invalid: ${globalHstsValidation.errors.join("; ")}`,
);
const notFoundHeaders = headerRules.get("/404.html");
assert.ok(
	notFoundHeaders,
	"Netlify _headers must include a specific 404 rule.",
);
assert.equal(notFoundHeaders["cache-control"], "no-cache");
assert.equal(notFoundHeaders["x-robots-tag"], "noindex, nofollow");
assert.doesNotMatch(
	netlifyConfig,
	/for\s*=\s*["']\/404\.html["']/i,
	"The 404 headers must not be shadowed by a more-specific netlify.toml rule.",
);

const prerenderedHtmlFiles = [];
function collectPrerenderedHtml(directory) {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const filePath = path.join(directory, entry.name);
		if (entry.isDirectory()) collectPrerenderedHtml(filePath);
		else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) {
			prerenderedHtmlFiles.push(filePath);
		}
	}
}
collectPrerenderedHtml(outputDir);
prerenderedHtmlFiles.sort((left, right) => left.localeCompare(right));

const publicHtmlFiles = prerenderedHtmlFiles.filter(
	(filePath) =>
		path.relative(outputDir, filePath).split(path.sep).join("/") !==
		"__spa-fallback.html",
);
assert.ok(
	publicHtmlFiles.some(
		(filePath) => path.relative(outputDir, filePath) === "404.html",
	),
	"A public 404.html document is required for the unknown-route fallback policy.",
);
assert.ok(
	!headerRules.has("/__spa-fallback.html"),
	"The internal SPA fallback must not receive its own public HTML policy; it redirects to /404.html.",
);

const expectedRoutePolicies = new Map();
for (const htmlPath of publicHtmlFiles) {
	const relativePath = path
		.relative(outputDir, htmlPath)
		.split(path.sep)
		.join("/");
	const html = readFileSync(htmlPath, "utf8");
	const expectedScriptHashes = collectInlineScriptHashes(html);
	const expectedStyleHashes = collectInlineStyleHashes(html);
	const paths = getNetlifyPathsForHtml(relativePath);
	for (const routePath of paths) {
		const previousDocument = expectedRoutePolicies.get(routePath);
		assert.equal(
			previousDocument,
			undefined,
			`More than one prerendered HTML document maps to ${routePath}.`,
		);
		expectedRoutePolicies.set(routePath, {
			relativePath,
			expectedScriptHashes,
			expectedStyleHashes,
		});
		const routeHeaders = headerRules.get(routePath);
		assert.ok(
			routeHeaders,
			`Netlify _headers must contain a specific rule for ${routePath}.`,
		);
		const csp = routeHeaders["content-security-policy"] ?? "";
		const cspValidation = validateContentSecurityPolicy(csp, {
			expectedScriptHashes,
			expectedStyleHashes,
		});
		assert.ok(
			cspValidation.valid,
			`Generated CSP for ${routePath} (${relativePath}) is invalid: ${cspValidation.errors.join("; ")}`,
		);
		assert.ok(
			Buffer.byteLength(csp, "utf8") <= 4096,
			`Generated CSP for ${routePath} must remain below the 4 KiB header budget.`,
		);
	}

	for (const attributes of getHtmlTagAttributes(html, "img")) {
		const source = attributes.src;
		if (!source) continue;
		assertLocalImageAsset(source, htmlPath);
	}

	for (const attributes of getHtmlTagAttributes(html, "script")) {
		const source = attributes.src;
		if (!source) continue;
		const url = new URL(source, "https://portfolio.invalid");
		assert.equal(
			url.origin,
			"https://portfolio.invalid",
			`Prerendered script must be same-origin under the current script-src policy: ${source} (${htmlPath})`,
		);
	}
}

const notFoundCsp = notFoundHeaders["content-security-policy"] ?? "";
assert.equal(
	globalHeaders["content-security-policy"],
	notFoundCsp,
	"The catch-all rule must use the 404 document CSP for unknown paths.",
);
const notFoundAliases = expectedRoutePolicies.get("/404.html");
assert.ok(
	notFoundAliases,
	"The 404 document policy must be included in the route map.",
);
assert.ok(
	[...headerRules.keys()].at(-1) === "/*",
	"The global catch-all rule must be last because Netlify applies the first matching _headers rule.",
);

const expectedHeaderPaths = new Set([...expectedRoutePolicies.keys(), "/*"]);
assert.deepEqual(
	[...headerRules.keys()].sort(),
	[...expectedHeaderPaths].sort(),
	"Netlify _headers must contain exactly the generated public HTML routes plus one catch-all rule.",
);
for (const [routePath] of expectedRoutePolicies) {
	const routeHeaders = headerRules.get(routePath);
	assert.ok(routeHeaders, `Missing route-specific headers for ${routePath}.`);
	assert.equal(
		routeHeaders["x-content-type-options"],
		"nosniff",
		`${routePath} must include X-Content-Type-Options.`,
	);
	assert.equal(
		routeHeaders["referrer-policy"],
		"strict-origin-when-cross-origin",
		`${routePath} must include Referrer-Policy.`,
	);
	assert.equal(
		routeHeaders["x-frame-options"],
		"DENY",
		`${routePath} must include X-Frame-Options.`,
	);
	assert.match(
		routeHeaders["permissions-policy"] ?? "",
		/camera=\(\).*microphone=\(\).*geolocation=\(\)/,
		`${routePath} must include the restrictive Permissions-Policy.`,
	);
	const routeHstsValidation = validateStrictTransportSecurity(
		routeHeaders["strict-transport-security"],
	);
	assert.ok(
		routeHstsValidation.valid,
		`${routePath} has an invalid HSTS policy: ${routeHstsValidation.errors.join("; ")}`,
	);
	assert.ok(
		routeHeaders["content-security-policy"],
		`${routePath} must have a Content-Security-Policy.`,
	);
}

assert.equal(
	globalHeaders["content-security-policy"],
	notFoundHeaders["content-security-policy"],
	"The catch-all rule must use the 404 document CSP for unknown paths.",
);

assert.match(
	netlifyConfig,
	/for\s*=\s*["']\/assets\/\*["'][\s\S]*?Cache-Control\s*=\s*["']public, max-age=31536000, immutable["']/,
	"Fingerprinted Vite assets should retain immutable caching.",
);
assert.match(
	netlifyConfig,
	/for\s*=\s*["']\/social\/\*["'][\s\S]*?Cache-Control\s*=\s*["']public, max-age=31536000, immutable["']/,
	"Versioned social preview assets should retain immutable caching.",
);
assert.match(
	netlifyConfig,
	/for\s*=\s*["']\/fonts\/\*["'][\s\S]*?Cache-Control\s*=\s*["']public, max-age=0, must-revalidate["']/,
	"Public fonts use stable filenames and must be revalidated.",
);

const sitemapPath = path.join(outputDir, "sitemap.xml");
const robotsPath = path.join(outputDir, "robots.txt");
const robotsTxt = readOutputFile(robotsPath, "Generated robots.txt");
assert.ok(existsSync(sitemapPath), "Generated sitemap.xml is required.");
const sitemap = readFileSync(sitemapPath, "utf8");
const indexableRoutes = staticRoutes.filter((routePath) => routePath !== "/");

const firstLocation = sitemap.match(/<loc>(https?:\/\/[^/]+)\//);
assert.ok(firstLocation, "Sitemap must contain an absolute site origin.");
const siteOrigin = firstLocation[1];
assert.equal(
	siteOrigin,
	expectedSiteOrigin,
	"Sitemap origin must match the canonical origin resolved for this build.",
);

for (const routePath of indexableRoutes) {
	const routePattern = escapeRegExp(routePath);
	assert.match(
		sitemap,
		new RegExp(`<loc>${escapeRegExp(siteOrigin)}${routePattern}</loc>`),
		`Sitemap is missing canonical route ${routePath}.`,
	);

	const html = readOutputFile(
		outputFileForRoute(routePath),
		`Prerendered route ${routePath}`,
	);
	const linkTags = getHtmlTagAttributes(html, "link");
	const canonicalLinks = linkTags.filter((attributes) =>
		attributes.rel?.split(/\s+/).includes("canonical"),
	);
	assert.ok(
		canonicalLinks.length === 1 &&
			canonicalLinks[0].href === `${siteOrigin}${routePath}`,
		`Canonical link is missing, duplicated, or incorrect for ${routePath}.`,
	);

	const alternateLinks = linkTags.filter((attributes) =>
		attributes.rel?.split(/\s+/).includes("alternate"),
	);
	for (const lang of ["en", "id"]) {
		const localizedPath = routePath.replace(/^\/(?:en|id)(?=\/|$)/, `/${lang}`);
		assert.ok(
			alternateLinks.some(
				(attributes) =>
					attributes.hreflang === lang &&
					attributes.href === `${siteOrigin}${localizedPath}`,
			),
			`The ${lang} hreflang alternate is missing or incorrect for ${routePath}.`,
		);
	}

	const defaultPath = routePath.replace(/^\/(?:en|id)(?=\/|$)/, "/en");
	assert.ok(
		alternateLinks.some(
			(attributes) =>
				attributes.hreflang === "x-default" &&
				attributes.href === `${siteOrigin}${defaultPath}`,
		),
		`The x-default hreflang alternate is missing or incorrect for ${routePath}.`,
	);

	const metaTags = getHtmlTagAttributes(html, "meta");
	const openGraphUrls = metaTags.filter(
		(attributes) => attributes.property === "og:url",
	);
	assert.ok(
		openGraphUrls.length === 1 &&
			openGraphUrls[0].content === `${siteOrigin}${routePath}`,
		`Open Graph URL is missing, duplicated, or incorrect for ${routePath}.`,
	);
	assert.equal(
		metaTags.filter((attributes) => attributes.property === "og:type").length,
		1,
		`Exactly one Open Graph type is required for ${routePath}.`,
	);
	assert.equal(
		metaTags.filter((attributes) => attributes.property === "og:site_name")
			.length,
		1,
		`Exactly one Open Graph site name is required for ${routePath}.`,
	);
	assert.match(html, /property="og:site_name" content="wahyukmr"/);
	assert.match(html, /property="og:title" content=/);
	assert.match(html, /property="og:description" content=/);
	assert.match(html, /name="twitter:card" content="summary/);
	assert.match(html, /name="twitter:title" content=/);
	assert.match(html, /name="twitter:description" content=/);

	const socialImageTags = metaTags.filter(
		(attributes) => attributes.property === "og:image",
	);
	assert.equal(
		socialImageTags.length,
		1,
		`Exactly one Open Graph image is required for ${routePath}.`,
	);
	const socialImageUrl = new URL(socialImageTags[0].content);
	assert.equal(
		socialImageUrl.origin,
		siteOrigin,
		`Social image for ${routePath} must be served from the site origin.`,
	);
	assert.match(
		socialImageUrl.pathname,
		/^\/social\/[a-z0-9-]+\.(?:png|jpg|jpeg)$/i,
		`Social image for ${routePath} must use a local raster asset.`,
	);
	assert.equal(
		socialImageUrl.pathname,
		expectedSocialImageForRoute(routePath),
		`The route ${routePath} must use its intended versioned social card.`,
	);
	const socialImageFile = path.join(
		outputDir,
		socialImageUrl.pathname.replace(/^\/+/, ""),
	);
	assert.ok(
		existsSync(socialImageFile),
		`Social image asset is missing for ${routePath}: ${socialImageUrl.pathname}`,
	);
	const imageBytes = readFileSync(socialImageFile);
	if (socialImageUrl.pathname.endsWith(".png")) {
		assert.deepEqual(
			Array.from(imageBytes.subarray(0, 8)),
			[137, 80, 78, 71, 13, 10, 26, 10],
			`Social PNG signature is invalid for ${routePath}.`,
		);
	} else {
		assert.deepEqual(
			Array.from(imageBytes.subarray(0, 3)),
			[255, 216, 255],
			`Social JPEG signature is invalid for ${routePath}.`,
		);
	}
	const dimensions = readRasterDimensions(imageBytes, socialImageUrl.pathname);
	assert.deepEqual(
		dimensions,
		{ width: 1200, height: 630 },
		`Social image for ${routePath} must be exactly 1200×630 pixels.`,
	);
	const secureImageUrls = metaTags.filter(
		(attributes) => attributes.property === "og:image:secure_url",
	);
	assert.ok(
		secureImageUrls.length === 1 &&
			secureImageUrls[0].content === socialImageUrl.toString(),
		`Open Graph secure image URL must match the image for ${routePath}.`,
	);
	const imageType = metaTags.find(
		(attributes) => attributes.property === "og:image:type",
	);
	assert.equal(
		imageType?.content,
		socialImageUrl.pathname.endsWith(".png") ? "image/png" : "image/jpeg",
		`Social image MIME type is incorrect for ${routePath}.`,
	);
	const twitterImages = metaTags.filter(
		(attributes) => attributes.name === "twitter:image",
	);
	assert.ok(
		twitterImages.length === 1 &&
			twitterImages[0].content === socialImageUrl.toString(),
		`Twitter image must match the Open Graph image for ${routePath}.`,
	);
	const imageAlt = metaTags.find(
		(attributes) => attributes.property === "og:image:alt",
	)?.content;
	assert.ok(
		imageAlt?.trim(),
		`Social image alt text is required for ${routePath}.`,
	);
	assert.match(
		imageAlt,
		routePath.startsWith("/id/")
			? /(?:Ilustrasi|Diagram)/
			: /(?:Rose Signal|CookNify|E-commerce)/,
		`Social image alt text must be localized for ${routePath}.`,
	);
	assert.ok(
		metaTags.some(
			(attributes) =>
				attributes.name === "twitter:image:alt" &&
				attributes.content === imageAlt,
		),
		`Twitter image alt text must match Open Graph for ${routePath}.`,
	);
	assert.match(html, /property="og:image:width" content="1200"/);
	assert.match(html, /property="og:image:height" content="630"/);
}

for (const homeRoute of ["/en", "/id"]) {
	const homeHtml = readOutputFile(
		outputFileForRoute(homeRoute),
		`${homeRoute} homepage for structured-data verification`,
	);
	const structuredDataScripts = Array.from(
		homeHtml.matchAll(
			/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
		),
		(match) => match[1],
	);
	assert.equal(
		structuredDataScripts.length,
		1,
		`${homeRoute} must publish exactly one JSON-LD graph.`,
	);
	const structuredData = JSON.parse(structuredDataScripts[0]);
	assert.equal(structuredData["@context"], "https://schema.org");
	assert.ok(
		Array.isArray(structuredData["@graph"]) &&
			structuredData["@graph"].length >= 2,
		`${homeRoute} must publish a non-empty Schema.org entity graph.`,
	);
	assert.ok(
		structuredData["@graph"].some(
			(entity) =>
				entity["@type"] === "Person" &&
				entity.name === "Wahyu Komarudin Hidayah" &&
				entity.sameAs?.includes("https://github.com/wahyukmr"),
		),
		`${homeRoute} Person entity must use the verified public profile link.`,
	);
	assert.ok(
		structuredData["@graph"].some(
			(entity) =>
				entity["@type"] === "WebSite" &&
				entity.url === siteOrigin &&
				entity.inLanguage?.includes("en") &&
				entity.inLanguage?.includes("id"),
		),
		`${homeRoute} WebSite entity must describe both supported languages.`,
	);
}

assert.equal(
	(sitemap.match(/<url>/g) ?? []).length,
	indexableRoutes.length,
	"Sitemap URL entries should match the canonical route count.",
);
assert.doesNotMatch(sitemap, /<lastmod>|<priority>|\/404(?:\/|<)/i);
assert.match(sitemap, /hreflang="en"/);
assert.match(sitemap, /hreflang="id"/);
assert.match(sitemap, /hreflang="x-default"/);
assert.match(
	robotsTxt,
	new RegExp(`^Sitemap:\\s+${escapeRegExp(siteOrigin)}/sitemap\\.xml$`, "m"),
);

const fallbackPath = path.join(outputDir, "__spa-fallback.html");
if (existsSync(fallbackPath)) {
	assert.ok(
		statSync(fallbackPath).size > 0,
		"The generated SPA fallback is empty.",
	);
}

console.log(
	`Static output verification passed: ${staticRoutes.length} prerendered routes, social preview assets, localized homepage structured data, custom 404, Netlify 404 routing, and robots/sitemap consistency.`,
);
