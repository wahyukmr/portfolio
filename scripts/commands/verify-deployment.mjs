#!/usr/bin/env node

import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { getProjectSocialCard } from "../../app/features/projects/seo/social-cards.ts";
import {
	getLocalizedPathAlternates,
	SUPPORTED_LANGS,
} from "../../app/lib/locale-config.ts";
import { DEFAULT_SOCIAL_IMAGE } from "../../app/lib/seo.ts";
import { PRODUCTION_SITE_URL } from "../../app/lib/site-config.ts";
import {
	discoverLocalizedContentEntries,
	expandLocalizedCollectionPaths,
} from "../content/collection-discovery.mjs";
import { CONTENT_COLLECTIONS } from "../content/collection-registry.mjs";
import {
	decodeXml,
	parseJsonLd,
	resolveDeploymentOrigin,
	validateHttpToHttpsRedirect,
} from "../lib/deployment-validation.mjs";
import { getHtmlTagAttributes } from "../lib/html-attributes.mjs";
import {
	collectInlineScriptHashes,
	collectInlineStyleHashes,
	validateContentSecurityPolicy,
	validateStrictTransportSecurity,
} from "../lib/security-policy.mjs";

const ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const OUTPUT_ASSETS_DIR = path.join(ROOT, "build", "client", "assets");
const TIMEOUT_MS = 20_000;

function printUsage() {
	const lines = [
		"Usage:",
		"  npm run verify:deployment -- --url https://your-deploy-preview.netlify.app",
		"",
		"The supplied URL must be the deployment origin only.",
		`Canonical URLs are expected to remain on ${PRODUCTION_SITE_URL}.`,
	];
	console.log(lines.join("\n"));
}

function getMetaValues(html, keyName, keyValue) {
	return getHtmlTagAttributes(html, "meta")
		.filter((attributes) => attributes[keyName] === keyValue)
		.map((attributes) => attributes.content ?? "");
}

function getLinkValues(html, predicate) {
	return getHtmlTagAttributes(html, "link").filter(predicate);
}

function check(condition, message, failures, passes) {
	if (condition) {
		passes.push(message);
	} else {
		failures.push(message);
	}
}

async function main() {
	const args = process.argv.slice(2);
	if (args.includes("--help") || args.includes("-h")) {
		printUsage();
		return;
	}
	const urlIndex = args.indexOf("--url");
	if (urlIndex < 0 || !args[urlIndex + 1]) printUsage();
	const deploymentOrigin = resolveDeploymentOrigin(args);
	const failures = [];
	const warnings = [];
	const passes = [];
	const responses = new Map();
	const socialImagePaths = new Set();

	console.log("Portfolio deployment verification");
	console.log(`Deployment: ${deploymentOrigin}`);
	console.log(`Expected canonical origin: ${PRODUCTION_SITE_URL}`);
	console.log("");

	async function request(routePath, method = "GET") {
		const key = `${method} ${routePath}`;
		if (responses.has(key)) return responses.get(key);

		try {
			const response = await fetch(`${deploymentOrigin}${routePath}`, {
				method,
				redirect: "follow",
				cache: "no-store",
				headers: {
					Accept:
						method === "HEAD"
							? "*/*"
							: "text/html,application/xml,text/plain,*/*",
					"User-Agent": "Portfolio-Release-Verifier/1.0",
				},
				signal: AbortSignal.timeout(TIMEOUT_MS),
			});
			const body = method === "HEAD" ? "" : await response.text();
			const result = { response, body };
			responses.set(key, result);

			for (const [headerName, expectedValue] of [
				["x-content-type-options", "nosniff"],
				["referrer-policy", "strict-origin-when-cross-origin"],
				["x-frame-options", "deny"],
			]) {
				check(
					(response.headers.get(headerName) ?? "").toLowerCase() ===
						expectedValue,
					`${method} ${routePath} includes ${headerName}: ${expectedValue}`,
					failures,
					passes,
				);
			}
			const permissionsPolicy = (
				response.headers.get("permissions-policy") ?? ""
			)
				.replace(/\s+/g, "")
				.toLowerCase();
			check(
				permissionsPolicy === "camera=(),microphone=(),geolocation=()",
				`${method} ${routePath} has the restrictive Permissions-Policy`,
				failures,
				passes,
			);
			const hstsValidation = validateStrictTransportSecurity(
				response.headers.get("strict-transport-security"),
			);
			check(
				hstsValidation.valid,
				`${method} ${routePath} has the approved HSTS policy` +
					(hstsValidation.errors.length
						? ` (${hstsValidation.errors.join("; ")})`
						: ""),
				failures,
				passes,
			);
			return result;
		} catch (error) {
			failures.push(
				`${method} ${routePath}: request failed (` +
					`${error instanceof Error ? error.message : String(error)}).`,
			);
			return undefined;
		}
	}

	if (new URL(deploymentOrigin).protocol === "https:") {
		const expectedHttpsUrl = new URL(
			"/en?m4_4_http_upgrade=1",
			deploymentOrigin,
		);
		const httpProbeUrl = new URL(expectedHttpsUrl);
		httpProbeUrl.protocol = "http:";
		try {
			const httpResponse = await fetch(httpProbeUrl, {
				method: "GET",
				redirect: "manual",
				cache: "no-store",
				headers: { "User-Agent": "Portfolio-Release-Verifier/1.0" },
				signal: AbortSignal.timeout(TIMEOUT_MS),
			});
			const redirectValidation = validateHttpToHttpsRedirect({
				status: httpResponse.status,
				location: httpResponse.headers.get("location"),
				expectedHttpsUrl: expectedHttpsUrl.href,
			});
			check(
				redirectValidation.valid,
				"HTTP requests redirect to the same HTTPS host while preserving path and query" +
					(redirectValidation.errors.length
						? ` (${redirectValidation.errors.join("; ")})`
						: ""),
				failures,
				passes,
			);
		} catch (error) {
			failures.push(
				`HTTP-to-HTTPS redirect probe failed (${error instanceof Error ? error.message : String(error)}).`,
			);
		}
	} else {
		warnings.push(
			"HTTP-to-HTTPS redirect verification was skipped for the loopback HTTP origin.",
		);
	}

	const indexableRouteSet = new Set();
	for (const lang of SUPPORTED_LANGS) {
		indexableRouteSet.add(`/${lang}`);
		indexableRouteSet.add(`/${lang}/about`);
		for (const collection of CONTENT_COLLECTIONS) {
			indexableRouteSet.add(collection.indexRoutePath.replace(":lang", lang));
		}
	}

	for (const collection of CONTENT_COLLECTIONS) {
		const entries = discoverLocalizedContentEntries({
			root: ROOT,
			collection,
		});
		for (const routePath of expandLocalizedCollectionPaths({
			collection,
			entries,
		})) {
			indexableRouteSet.add(routePath);
		}
	}

	const indexableRoutes = [...indexableRouteSet].sort((a, b) =>
		a.localeCompare(b),
	);

	for (const routePath of ["/", ...indexableRoutes]) {
		const result = await request(routePath);
		if (!result) continue;

		const { response, body } = result;
		check(
			response.status === 200,
			`${routePath} returns HTTP 200`,
			failures,
			passes,
		);
		check(
			(response.headers.get("content-type") ?? "").includes("text/html"),
			`${routePath} is served as HTML`,
			failures,
			passes,
		);
		const routeCsp = response.headers.get("content-security-policy") ?? "";
		const routeCspValidation = validateContentSecurityPolicy(routeCsp, {
			expectedScriptHashes: collectInlineScriptHashes(body),
			expectedStyleHashes: collectInlineStyleHashes(body),
		});
		check(
			routeCspValidation.valid,
			`${routePath} receives a CSP whose hashes match this HTML document` +
				(routeCspValidation.errors.length
					? ` (${routeCspValidation.errors.join("; ")})`
					: ""),
			failures,
			passes,
		);
		if (routePath === "/") {
			const rootHead =
				body.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
			const googleVerificationTags = getMetaValues(
				rootHead,
				"name",
				"google-site-verification",
			);
			check(
				googleVerificationTags.length === 1 &&
					googleVerificationTags[0] ===
						"0Q18gPj0in3QgprFJlzBh9Up5boSopBIOaZM44GqtC8",
				"Root HTML head contains the owner-provided Google verification tag exactly once",
				failures,
				passes,
			);
			check(
				/noindex/i.test(body),
				"Root language selector is noindex",
				failures,
				passes,
			);
			check(
				body.includes('href="/en"'),
				"Root includes an English link",
				failures,
				passes,
			);
			check(
				body.includes('href="/id"'),
				"Root includes an Indonesian link",
				failures,
				passes,
			);
			check(
				!/<meta\s+name="googlebot"\s+content="notranslate"/i.test(body),
				"Root does not disable translated search features",
				failures,
				passes,
			);
			continue;
		}

		const [, lang] = routePath.split("/");
		const expectedCanonical = `${PRODUCTION_SITE_URL}${routePath}`;
		const canonicalLinks = getLinkValues(body, (attributes) =>
			attributes.rel?.split(/\s+/).includes("canonical"),
		);
		check(
			canonicalLinks.length === 1 &&
				canonicalLinks[0].href === expectedCanonical,
			`${routePath} has one self-referencing production canonical`,
			failures,
			passes,
		);

		const localizedPaths = getLocalizedPathAlternates(routePath);
		const expectedAlternates = {
			en: `${PRODUCTION_SITE_URL}${localizedPaths.en}`,
			id: `${PRODUCTION_SITE_URL}${localizedPaths.id}`,
			"x-default": `${PRODUCTION_SITE_URL}${localizedPaths.xDefault}`,
		};
		const alternates = getLinkValues(body, (attributes) =>
			attributes.rel?.split(/\s+/).includes("alternate"),
		);
		for (const [language, href] of Object.entries(expectedAlternates)) {
			check(
				alternates.some(
					(attributes) =>
						attributes.hreflang === language && attributes.href === href,
				),
				`${routePath} has the expected ${language} hreflang alternate`,
				failures,
				passes,
			);
		}

		const robots = getMetaValues(body, "name", "robots");
		check(
			robots.length === 1 && robots[0] === "index, follow",
			`${routePath} has one index, follow robots directive`,
			failures,
			passes,
		);
		check(
			!/<meta\s+name="googlebot"\s+content="notranslate"/i.test(body),
			`${routePath} does not disable translated search features`,
			failures,
			passes,
		);

		const title = body.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? "";
		const description = getMetaValues(body, "name", "description")[0] ?? "";
		const ogUrl = getMetaValues(body, "property", "og:url");
		const ogType = getMetaValues(body, "property", "og:type");
		const ogTitle = getMetaValues(body, "property", "og:title");
		const ogDescription = getMetaValues(body, "property", "og:description");
		const ogSiteName = getMetaValues(body, "property", "og:site_name");
		const ogLocale = getMetaValues(body, "property", "og:locale");
		const twitterCard = getMetaValues(body, "name", "twitter:card");
		const twitterTitle = getMetaValues(body, "name", "twitter:title");
		const twitterDescription = getMetaValues(
			body,
			"name",
			"twitter:description",
		);
		const ogImage = getMetaValues(body, "property", "og:image");
		const ogSecureImage = getMetaValues(
			body,
			"property",
			"og:image:secure_url",
		);
		const ogImageType = getMetaValues(body, "property", "og:image:type");
		const ogImageWidth = getMetaValues(body, "property", "og:image:width");
		const ogImageHeight = getMetaValues(body, "property", "og:image:height");
		const ogImageAlt = getMetaValues(body, "property", "og:image:alt");
		const twitterImage = getMetaValues(body, "name", "twitter:image");
		const twitterImageAlt = getMetaValues(body, "name", "twitter:image:alt");
		const expectedLocale = lang === "id" ? "id_ID" : "en_US";
		const expectedAlternateLocale = lang === "id" ? "en_US" : "id_ID";
		const htmlLanguage = getHtmlTagAttributes(body, "html")[0]?.lang ?? "";
		const ogAlternateLocale = getMetaValues(
			body,
			"property",
			"og:locale:alternate",
		);

		check(
			htmlLanguage === lang,
			`${routePath} has the correct html lang attribute`,
			failures,
			passes,
		);
		check(Boolean(title), `${routePath} has a title`, failures, passes);
		check(
			Boolean(description.trim()),
			`${routePath} has a meta description`,
			failures,
			passes,
		);
		check(
			ogUrl.length === 1 && ogUrl[0] === expectedCanonical,
			`${routePath} has the expected og:url`,
			failures,
			passes,
		);
		check(
			ogType.length === 1 && ogType[0] === "website",
			`${routePath} has exactly one website Open Graph type`,
			failures,
			passes,
		);
		check(
			Boolean(ogTitle[0]?.trim()),
			`${routePath} has og:title`,
			failures,
			passes,
		);
		check(
			Boolean(ogDescription[0]?.trim()),
			`${routePath} has og:description`,
			failures,
			passes,
		);
		check(
			ogSiteName.length === 1 && ogSiteName[0] === "wahyukmr",
			`${routePath} has og:site_name`,
			failures,
			passes,
		);
		check(
			ogLocale.length === 1 && ogLocale[0] === expectedLocale,
			`${routePath} has the localized Open Graph locale`,
			failures,
			passes,
		);
		check(
			ogAlternateLocale.length === 1 &&
				ogAlternateLocale[0] === expectedAlternateLocale,
			`${routePath} has the alternate Open Graph locale`,
			failures,
			passes,
		);
		check(
			twitterCard.length === 1 && twitterCard[0] === "summary_large_image",
			`${routePath} uses a summary_large_image Twitter card`,
			failures,
			passes,
		);
		check(
			Boolean(twitterTitle[0]?.trim()),
			`${routePath} has twitter:title`,
			failures,
			passes,
		);
		check(
			Boolean(twitterDescription[0]?.trim()),
			`${routePath} has twitter:description`,
			failures,
			passes,
		);

		const projectRoute = routePath.match(/^\/(en|id)\/projects\/([^/]+)$/);
		const expectedImagePath = projectRoute
			? (getProjectSocialCard(projectRoute[2], projectRoute[1])?.path ??
				DEFAULT_SOCIAL_IMAGE)
			: DEFAULT_SOCIAL_IMAGE;
		let actualImagePath;
		try {
			const imageUrl = new URL(ogImage[0] ?? "");
			actualImagePath = imageUrl.pathname;
			check(
				imageUrl.origin === PRODUCTION_SITE_URL &&
					!imageUrl.username &&
					!imageUrl.password &&
					!imageUrl.search &&
					!imageUrl.hash,
				`${routePath} uses a same-origin, stable social image URL`,
				failures,
				passes,
			);
		} catch {
			check(
				false,
				`${routePath} has a valid absolute og:image URL`,
				failures,
				passes,
			);
		}
		check(
			ogImage.length === 1 && actualImagePath === expectedImagePath,
			`${routePath} uses its intended versioned social card`,
			failures,
			passes,
		);
		check(
			ogSecureImage.length === 1 && ogSecureImage[0] === ogImage[0],
			`${routePath} has a matching og:image:secure_url`,
			failures,
			passes,
		);
		const expectedImageType = expectedImagePath.endsWith(".png")
			? "image/png"
			: "image/jpeg";
		check(
			ogImageType.length === 1 && ogImageType[0] === expectedImageType,
			`${routePath} declares the correct social image MIME type`,
			failures,
			passes,
		);
		check(
			ogImageWidth.length === 1 &&
				ogImageWidth[0] === "1200" &&
				ogImageHeight.length === 1 &&
				ogImageHeight[0] === "630",
			`${routePath} declares 1200×630 social image dimensions`,
			failures,
			passes,
		);
		check(
			Boolean(ogImageAlt[0]?.trim()) &&
				twitterImageAlt.length === 1 &&
				twitterImageAlt[0] === ogImageAlt[0],
			`${routePath} has matching social image alt text`,
			failures,
			passes,
		);
		check(
			twitterImage.length === 1 && twitterImage[0] === ogImage[0],
			`${routePath} uses the same image for Open Graph and Twitter`,
			failures,
			passes,
		);
		if (actualImagePath === expectedImagePath)
			socialImagePaths.add(actualImagePath);
	}

	for (const imagePath of socialImagePaths) {
		const imageResult = await request(imagePath, "HEAD");
		if (!imageResult) continue;
		const expectedContentType = imagePath.endsWith(".png")
			? "image/png"
			: "image/jpeg";
		const contentType = (imageResult.response.headers.get("content-type") ?? "")
			.split(";")[0]
			.trim()
			.toLowerCase();
		const cacheControl = (
			imageResult.response.headers.get("cache-control") ?? ""
		).toLowerCase();
		check(
			imageResult.response.status === 200,
			`${imagePath} is publicly available`,
			failures,
			passes,
		);
		check(
			contentType === expectedContentType,
			`${imagePath} is served as ${expectedContentType}`,
			failures,
			passes,
		);
		check(
			cacheControl.includes("max-age=31536000") &&
				cacheControl.includes("immutable"),
			`${imagePath} uses immutable versioned caching`,
			failures,
			passes,
		);
	}

	for (const homePath of ["/en", "/id"]) {
		const homeResult = await request(homePath);
		if (!homeResult) continue;
		const structuredData = parseJsonLd(homeResult.body);
		const graph = Array.isArray(structuredData?.["@graph"])
			? structuredData["@graph"]
			: [];
		check(
			structuredData?.["@context"] === "https://schema.org" &&
				graph.length >= 2,
			`${homePath} publishes one valid Schema.org JSON-LD graph`,
			failures,
			passes,
		);
		check(
			graph.some(
				(entity) =>
					entity["@type"] === "Person" &&
					entity.name === "Wahyu Komarudin Hidayah" &&
					entity.sameAs?.includes("https://github.com/wahyukmr"),
			),
			`${homePath} publishes the verified Person entity`,
			failures,
			passes,
		);
		check(
			graph.some(
				(entity) =>
					entity["@type"] === "WebSite" &&
					entity.url === PRODUCTION_SITE_URL &&
					entity.inLanguage?.includes("en") &&
					entity.inLanguage?.includes("id"),
			),
			`${homePath} publishes the bilingual WebSite entity`,
			failures,
			passes,
		);
	}

	const robotsResult = await request("/robots.txt");
	if (robotsResult) {
		const { response, body } = robotsResult;
		check(
			response.status === 200,
			"/robots.txt returns HTTP 200",
			failures,
			passes,
		);
		check(
			body.includes(`Sitemap: ${PRODUCTION_SITE_URL}/sitemap.xml`),
			"robots.txt references the production sitemap origin",
			failures,
			passes,
		);
	}

	const sitemapResult = await request("/sitemap.xml");
	if (sitemapResult) {
		const { response, body } = sitemapResult;
		check(
			response.status === 200,
			"/sitemap.xml returns HTTP 200",
			failures,
			passes,
		);
		check(
			(body.match(/<loc>/g) ?? []).length === indexableRoutes.length,
			"Sitemap URL count matches all canonical EN/ID routes",
			failures,
			passes,
		);

		const locations = Array.from(
			body.matchAll(/<loc>([\s\S]*?)<\/loc>/g),
			(match) => decodeXml(match[1].trim()),
		);
		const urlEntries = Array.from(
			body.matchAll(/<url>([\s\S]*?)<\/url>/g),
			(match) => match[1],
		);
		for (const routePath of indexableRoutes) {
			check(
				locations.includes(`${PRODUCTION_SITE_URL}${routePath}`),
				`Sitemap includes ${routePath}`,
				failures,
				passes,
			);
			const entry = urlEntries.find((candidate) =>
				candidate.includes(`<loc>${PRODUCTION_SITE_URL}${routePath}</loc>`),
			);
			const localizedPaths = getLocalizedPathAlternates(routePath);
			const expectedEn = `${PRODUCTION_SITE_URL}${localizedPaths.en}`;
			const expectedId = `${PRODUCTION_SITE_URL}${localizedPaths.id}`;
			check(
				Boolean(entry) &&
					entry.includes(`hreflang="en" href="${expectedEn}"`) &&
					entry.includes(`hreflang="id" href="${expectedId}"`) &&
					entry.includes(`hreflang="x-default" href="${expectedEn}"`),
				`Sitemap includes EN/ID/x-default alternates for ${routePath}`,
				failures,
				passes,
			);
		}
		check(
			!locations.includes(PRODUCTION_SITE_URL + "/"),
			"Sitemap excludes the root language selector",
			failures,
			passes,
		);
		check(
			!body.includes("/404") && !body.includes("__spa-fallback"),
			"Sitemap excludes 404 and SPA fallback documents",
			failures,
			passes,
		);
	}

	const notFoundResult = await request("/404.html");
	if (notFoundResult) {
		const { response } = notFoundResult;
		check(
			response.status === 200,
			"/404.html is directly available",
			failures,
			passes,
		);
		check(
			(response.headers.get("x-robots-tag") ?? "")
				.toLowerCase()
				.includes("noindex"),
			"/404.html sends an X-Robots-Tag noindex header",
			failures,
			passes,
		);
		check(
			(response.headers.get("cache-control") ?? "").includes("no-cache"),
			"/404.html is not cached as an immutable page",
			failures,
			passes,
		);
		const notFoundCsp = response.headers.get("content-security-policy") ?? "";
		const notFoundCspValidation = validateContentSecurityPolicy(notFoundCsp, {
			expectedScriptHashes: collectInlineScriptHashes(notFoundResult.body),
			expectedStyleHashes: collectInlineStyleHashes(notFoundResult.body),
		});
		check(
			notFoundCspValidation.valid,
			"/404.html receives a valid Content-Security-Policy",
			failures,
			passes,
		);
		if (notFoundCspValidation.valid) {
			const allowedScripts = new Set(
				notFoundCspValidation.directives.get("script-src") ?? [],
			);
			const allowedStyles = new Set(
				notFoundCspValidation.directives.get("style-src-elem") ?? [],
			);
			check(
				collectInlineScriptHashes(notFoundResult.body).every((hash) =>
					allowedScripts.has(hash),
				),
				"/404.html inline scripts are authorized by its own CSP",
				failures,
				passes,
			);
			check(
				collectInlineStyleHashes(notFoundResult.body).every((hash) =>
					allowedStyles.has(hash),
				),
				"/404.html inline style elements are authorized by its own CSP",
				failures,
				passes,
			);
		}
	}

	const unknownRoute = `/__release-readiness-404-${Date.now()}`;
	for (const routePath of ["/__spa-fallback.html", unknownRoute]) {
		const result = await request(routePath);
		if (!result) continue;
		check(
			result.response.status === 404,
			`${routePath} returns a real HTTP 404`,
			failures,
			passes,
		);
		const routeCsp = validateContentSecurityPolicy(
			result.response.headers.get("content-security-policy") ?? "",
		);
		const exactRouteCsp = validateContentSecurityPolicy(
			result.response.headers.get("content-security-policy") ?? "",
			{
				expectedScriptHashes: collectInlineScriptHashes(result.body),
				expectedStyleHashes: collectInlineStyleHashes(result.body),
			},
		);
		check(
			routeCsp.valid && exactRouteCsp.valid,
			`${routePath} 404 response uses the exact fallback document CSP` +
				(exactRouteCsp.errors.length
					? ` (${exactRouteCsp.errors.join("; ")})`
					: ""),
			failures,
			passes,
		);
		check(
			/noindex/i.test(result.body),
			`${routePath} does not invite indexing`,
			failures,
			passes,
		);
	}

	const securityResult = await request("/en", "HEAD");
	if (securityResult) {
		const headers = securityResult.response.headers;
		const cspValidation = validateContentSecurityPolicy(
			headers.get("content-security-policy") ?? "",
		);
		check(
			cspValidation.valid,
			"HEAD /en returns a valid route-specific Content-Security-Policy",
			failures,
			passes,
		);
	}

	for (const routePath of ["/robots.txt", "/sitemap.xml"]) {
		const result = await request(routePath, "HEAD");
		if (!result) continue;
		const cacheControl = (
			result.response.headers.get("cache-control") ?? ""
		).toLowerCase();
		const mustRevalidate = cacheControl.includes("must-revalidate");
		const hasZeroMaxAge = cacheControl.includes("max-age=0");
		check(
			hasZeroMaxAge && mustRevalidate,
			`${routePath} is configured for revalidation`,
			failures,
			passes,
		);
	}

	for (const fontName of ["GeneralSans-Regular.woff2"]) {
		const result = await request(`/fonts/${fontName}`, "HEAD");
		if (!result) continue;
		const cacheControl = (
			result.response.headers.get("cache-control") ?? ""
		).toLowerCase();
		check(
			result.response.status === 200,
			`/fonts/${fontName} is available`,
			failures,
			passes,
		);
		const mustRevalidate = cacheControl.includes("must-revalidate");
		const hasZeroMaxAge = cacheControl.includes("max-age=0");
		check(
			hasZeroMaxAge && mustRevalidate,
			`/fonts/${fontName} is configured for revalidation`,
			failures,
			passes,
		);
	}

	if (existsSync(OUTPUT_ASSETS_DIR)) {
		const heroChunk = readdirSync(OUTPUT_ASSETS_DIR).find((name) =>
			/^HeroSceneCanvas-[\w-]+\.js$/.test(name),
		);
		if (heroChunk) {
			const result = await request(`/assets/${heroChunk}`, "HEAD");
			if (result) {
				const cacheControl = (
					result.response.headers.get("cache-control") ?? ""
				).toLowerCase();
				check(
					result.response.status === 200,
					"HeroSceneCanvas chunk is available on the deployment",
					failures,
					passes,
				);
				check(
					cacheControl.includes("max-age=31536000") &&
						cacheControl.includes("immutable"),
					"Fingerprint-named HeroSceneCanvas chunk uses immutable caching",
					failures,
					passes,
				);
				const encoding = result.response.headers.get("content-encoding");
				if (encoding && /^(br|gzip|zstd)$/i.test(encoding.trim())) {
					passes.push(`HeroSceneCanvas is served with ${encoding} compression`);
				} else {
					warnings.push(
						"HeroSceneCanvas compression could not be confirmed from HEAD. " +
							"Inspect its GET response in DevTools Network.",
					);
				}
			}
		}
	} else {
		warnings.push(
			"Local build/client/assets is missing; fingerprinted asset cache " +
				"and scene compression checks were skipped.",
		);
	}

	console.log("Verification results");
	for (const message of passes) console.log(`PASS  ${message}`);
	for (const message of warnings) console.warn(`WARN  ${message}`);
	for (const message of failures) console.error(`FAIL  ${message}`);
	console.log("");
	const summary = [
		`${passes.length} passed`,
		`${warnings.length} warnings`,
		`${failures.length} failures`,
	];
	console.log(summary.join(" · "));

	if (failures.length > 0) process.exitCode = 1;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : undefined;
if (invokedPath && fileURLToPath(import.meta.url) === invokedPath) {
	main().catch((error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	});
}
