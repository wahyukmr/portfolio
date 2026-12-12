import fs from "node:fs";
import path from "node:path";

import type { Config } from "@react-router/dev/config";
import type { RouteConfigEntry } from "@react-router/dev/routes";
import { loadEnv } from "vite";

import {
	DEFAULT_LANG,
	resolveSiteUrl,
	SUPPORTED_LANGS,
} from "./app/lib/site-config.ts";
import routes from "./app/routes";

const PROJECTS_DIR = path.join(process.cwd(), "app", "content", "projects");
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

const REQUIRED_ROUTE_TEMPLATES = [
	"/",
	"/:lang",
	"/:lang/about",
	"/:lang/projects",
	"/:lang/projects/:slug",
	"/:lang/contact",
];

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

function getProjectSlugs(): string[] {
	if (!fs.existsSync(PROJECTS_DIR)) {
		throw new Error(`Project content directory is missing: ${PROJECTS_DIR}`);
	}

	const slugs = fs
		.readdirSync(PROJECTS_DIR, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort((a, b) => a.localeCompare(b));

	if (slugs.length === 0) {
		throw new Error(
			`No project directories found in ${PROJECTS_DIR}. Add at least one published project or update the prerender policy explicitly.`,
		);
	}

	for (const slug of slugs) {
		if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
			throw new Error(`Invalid project directory name: "${slug}".`);
		}

		for (const lang of SUPPORTED_LANGS) {
			const contentPath = path.join(PROJECTS_DIR, slug, `${lang}.md`);
			if (!fs.existsSync(contentPath)) {
				throw new Error(
					`Project "${slug}" is missing its required ${lang}.md content file: ${contentPath}`,
				);
			}
		}
	}

	return slugs;
}

function getAllPrerenderPaths(): string[] {
	const templates = extractRouteTemplates(routes);
	const templateSet = new Set(templates);

	for (const requiredTemplate of REQUIRED_ROUTE_TEMPLATES) {
		if (!templateSet.has(requiredTemplate)) {
			throw new Error(
				`Required prerender route template is missing: ${requiredTemplate}`,
			);
		}
	}

	const projectSlugs = getProjectSlugs();
	const resolvedPaths = new Set<string>();

	for (const template of templates) {
		const parameterNames = [...template.matchAll(/:([A-Za-z0-9_]+)/g)].map(
			(match) => match[1],
		);
		const unsupportedParameters = parameterNames.filter(
			(name) => name !== "lang" && name !== "slug",
		);

		if (unsupportedParameters.length > 0) {
			throw new Error(
				`Prerender route contains unsupported parameter(s) in "${template}": ${unsupportedParameters.join(", ")}`,
			);
		}

		if (parameterNames.includes("slug") && !parameterNames.includes("lang")) {
			throw new Error(
				`Dynamic project route must include :lang: "${template}"`,
			);
		}

		if (parameterNames.includes("slug")) {
			for (const slug of projectSlugs) {
				for (const lang of SUPPORTED_LANGS) {
					resolvedPaths.add(
						template.replace(":lang", lang).replace(":slug", slug),
					);
				}
			}
			continue;
		}

		if (parameterNames.includes("lang")) {
			for (const lang of SUPPORTED_LANGS) {
				resolvedPaths.add(template.replace(":lang", lang));
			}
			continue;
		}

		if (parameterNames.length === 0) {
			resolvedPaths.add(template);
		}
	}

	return [...resolvedPaths].sort((a, b) => {
		if (a === "/") return -1;
		if (b === "/") return 1;
		return a.localeCompare(b);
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

function getLocalizedPath(routePath: string, lang: string): string | undefined {
	const match = routePath.match(/^\/(?:en|id)(\/.*)?$/);
	if (!match) return undefined;
	return `/${lang}${match[1] ?? ""}`;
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
