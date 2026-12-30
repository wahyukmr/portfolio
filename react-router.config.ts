import fs from "node:fs";
import path from "node:path";

import type { Config } from "@react-router/dev/config";
import type { RouteConfigEntry } from "@react-router/dev/routes";
import { loadEnv } from "vite";

import {
	DEFAULT_LANG,
	SUPPORTED_LANGS,
	localizePathname,
} from "./app/lib/locale-config.ts";
import { resolveSiteUrl } from "./app/lib/site-config.ts";
import routes from "./app/routes";
import { CONTENT_COLLECTIONS } from "./scripts/content/collection-registry.mjs";
import { buildPrerenderPaths } from "./scripts/content/prerender-routes.mjs";

const OUTPUT_DIR = path.join(process.cwd(), "build", "client");
const SITEMAP_PATH = path.join(OUTPUT_DIR, "sitemap.xml");
const ROBOTS_PATH = path.join(OUTPUT_DIR, "robots.txt");

const env = loadEnv("production", process.cwd(), "VITE_");
const isNetlifyBuild = process.env.NETLIFY === "true";
const siteUrl = resolveSiteUrl({
	isNetlifyBuild,
	netlifyUrl: process.env.URL,
	localUrl: env.VITE_SITE_URL,
});

if (isNetlifyBuild && !process.env.URL) {
	throw new Error(
		"Netlify build is missing the primary URL environment variable. Configure the site's primary URL before building canonical metadata and sitemap.xml.",
	);
}

const REQUIRED_STATIC_ROUTE_TEMPLATES = ["/", "/:lang", "/:lang/about"];

function extractRouteTemplates(
	entries: RouteConfigEntry[],
	parentPath = "",
): string[] {
	const templates: string[] = [];

	for (const entry of entries) {
		const segment = entry.path ? `/${entry.path.replace(/^\/+/, "")}` : "";
		const fullPath = `${parentPath}${segment}` || "/";
		const children = entry.children ?? [];
		const hasChildren = children.length > 0;

		if (!fullPath.includes("*") && (entry.index || !hasChildren)) {
			templates.push(fullPath);
		}

		if (hasChildren) {
			templates.push(...extractRouteTemplates(children, fullPath));
		}
	}

	return templates;
}

function getAllPrerenderPaths(): string[] {
	return buildPrerenderPaths({
		root: process.cwd(),
		routeTemplates: extractRouteTemplates(routes),
		requiredStaticRouteTemplates: REQUIRED_STATIC_ROUTE_TEMPLATES,
		collections: CONTENT_COLLECTIONS,
		supportedLocales: SUPPORTED_LANGS,
	});
}

function escapeXml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

function getLocalizedPath(
	routePath: string,
	lang: (typeof SUPPORTED_LANGS)[number],
): string | undefined {
	const routeLocale = routePath.split("/").filter(Boolean)[0];
	if (!SUPPORTED_LANGS.some((supportedLang) => supportedLang === routeLocale)) {
		return undefined;
	}
	if (!SUPPORTED_LANGS.some((supportedLang) => supportedLang === lang)) {
		return undefined;
	}
	return localizePathname(routePath, lang);
}

function generateSitemapXml(paths: string[]): string {
	if (!siteUrl) {
		throw new Error(
			"Cannot generate sitemap.xml without a configured site URL.",
		);
	}

	const indexablePaths = paths.filter((routePath) => routePath !== "/");
	const pathSet = new Set(indexablePaths);

	const urls = indexablePaths
		.map((routePath) => {
			const alternates = SUPPORTED_LANGS.map((lang) => {
				const localizedPath = getLocalizedPath(routePath, lang);
				if (!localizedPath || !pathSet.has(localizedPath)) return undefined;
				return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(`${siteUrl}${localizedPath}`)}" />`;
			}).filter((item): item is string => Boolean(item));

			const defaultPath = getLocalizedPath(routePath, DEFAULT_LANG);
			if (defaultPath && pathSet.has(defaultPath)) {
				alternates.push(
					`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${siteUrl}${defaultPath}`)}" />`,
				);
			}

			const alternateXml = alternates.length
				? `\n${alternates.join("\n")}`
				: "";
			return `  <url>\n    <loc>${escapeXml(`${siteUrl}${routePath}`)}</loc>${alternateXml}\n  </url>`;
		})
		.join("\n");

	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

function writeDeploymentMetadata(paths: string[]): void {
	fs.mkdirSync(OUTPUT_DIR, { recursive: true });

	if (!siteUrl) {
		fs.rmSync(SITEMAP_PATH, { force: true });
		fs.writeFileSync(ROBOTS_PATH, "User-agent: *\nAllow: /\n", "utf-8");
		return;
	}

	fs.writeFileSync(SITEMAP_PATH, generateSitemapXml(paths), "utf-8");
	fs.writeFileSync(
		ROBOTS_PATH,
		`User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
		"utf-8",
	);
}

export default {
	ssr: false,
	async prerender() {
		return getAllPrerenderPaths();
	},
	async buildEnd() {
		writeDeploymentMetadata(getAllPrerenderPaths());
	},
} satisfies Config;
