import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { loadEnv } from "vite";

import { getHtmlTagAttributes } from "./html-attributes.mjs";

const root = process.cwd();
const outputDir = path.join(root, "build", "client");
const projectsDir = path.join(root, "app", "content", "projects");
const productionSiteOrigin = "https://wahyukmr.netlify.app";
const buildEnv = loadEnv("production", root, "VITE_");
const localSiteUrl =
	process.env.VITE_SITE_URL?.trim() || buildEnv.VITE_SITE_URL;
const expectedSiteOrigin =
	process.env.NETLIFY === "true"
		? productionSiteOrigin
		: localSiteUrl
			? new URL(localSiteUrl).origin
			: productionSiteOrigin;

function outputFileForRoute(routePath) {
	const segments = routePath.split("/").filter(Boolean);
	return path.join(outputDir, ...segments, "index.html");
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
assert.match(netlifyConfig, /X-Content-Type-Options\s*=\s*["']nosniff["']/);
assert.match(
	netlifyConfig,
	/Referrer-Policy\s*=\s*["']strict-origin-when-cross-origin["']/,
);
assert.match(netlifyConfig, /X-Frame-Options\s*=\s*["']DENY["']/);
assert.match(netlifyConfig, /frame-ancestors 'none'/);
assert.match(
	netlifyConfig,
	/for\s*=\s*["']\/assets\/\*["'][\s\S]*?Cache-Control\s*=\s*["']public, max-age=31536000, immutable["']/,
	"Fingerprinted Vite assets should retain immutable caching.",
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

	const openGraphUrls = getHtmlTagAttributes(html, "meta").filter(
		(attributes) => attributes.property === "og:url",
	);
	assert.ok(
		openGraphUrls.length === 1 &&
			openGraphUrls[0].content === `${siteOrigin}${routePath}`,
		`Open Graph URL is missing, duplicated, or incorrect for ${routePath}.`,
	);
	assert.match(html, /property="og:site_name" content="wahyukmr"/);
	assert.match(html, /property="og:title" content=/);
	assert.match(html, /property="og:description" content=/);
	assert.match(html, /name="twitter:card" content="summary/);
	assert.match(html, /name="twitter:title" content=/);
	assert.match(html, /name="twitter:description" content=/);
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
	`Static output verification passed: ${staticRoutes.length} prerendered routes, custom 404, Netlify 404 routing, and robots/sitemap consistency.`,
);
