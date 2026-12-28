import {
	discoverLocalizedContentEntries,
	expandLocalizedCollectionPaths,
} from "./collection-discovery.mjs";

/** @typedef {import("./collection-discovery.mjs").ContentCollection} ContentCollection */

/**
 * Resolve the route templates into the exact static route set for React Router.
 * Localized collection entries are discovered from the registry; route templates
 * that use unsupported parameters fail the build rather than being skipped.
 * @param {{
 *   root?: string,
 *   routeTemplates?: readonly string[],
 *   requiredStaticRouteTemplates?: readonly string[],
 *   collections?: readonly ContentCollection[],
 *   supportedLocales?: readonly string[]
 * }} options
 * @returns {string[]}
 */
export function buildPrerenderPaths({
	root = process.cwd(),
	routeTemplates = [],
	requiredStaticRouteTemplates = [],
	collections = [],
	supportedLocales = [],
} = {}) {
	if (!Array.isArray(supportedLocales) || supportedLocales.length === 0) {
		throw new Error(
			"At least one supported locale is required for prerendering.",
		);
	}

	const templateSet = new Set(routeTemplates);

	for (const requiredTemplate of requiredStaticRouteTemplates) {
		if (!templateSet.has(requiredTemplate)) {
			throw new Error(
				`Required prerender route template is missing: ${requiredTemplate}`,
			);
		}
	}

	const resolvedPaths = new Set();
	const collectionIds = new Set();
	const registeredDynamicRoutes = new Set();
	for (const collection of collections) {
		if (collectionIds.has(collection.id)) {
			throw new Error(`Duplicate content collection id: ${collection.id}`);
		}
		if (registeredDynamicRoutes.has(collection.routePath)) {
			throw new Error(
				`Duplicate content collection route template: ${collection.routePath}`,
			);
		}
		collectionIds.add(collection.id);
		registeredDynamicRoutes.add(collection.routePath);
	}

	for (const collection of collections) {
		const missingLocales = supportedLocales.filter(
			(locale) => !collection.locales?.includes(locale),
		);
		const unknownLocales = (collection.locales ?? []).filter(
			(locale) => !supportedLocales.includes(locale),
		);
		if (missingLocales.length > 0 || unknownLocales.length > 0) {
			throw new Error(
				`Content collection "${collection.id}" locale configuration must match the supported site locales. Missing: ${missingLocales.join(", ") || "none"}; unknown: ${unknownLocales.join(", ") || "none"}.`,
			);
		}

		for (const requiredTemplate of [
			collection.indexRoutePath,
			collection.routePath,
		]) {
			if (!templateSet.has(requiredTemplate)) {
				throw new Error(
					`Content collection "${collection.id}" requires a route template that is missing from app/routes.ts: ${requiredTemplate}`,
				);
			}
		}

		const entries = discoverLocalizedContentEntries({ root, collection });
		for (const routePath of expandLocalizedCollectionPaths({
			collection,
			entries,
		})) {
			resolvedPaths.add(routePath);
		}
	}

	for (const template of routeTemplates) {
		const parameterNames = [...template.matchAll(/:([A-Za-z0-9_]+)/g)].map(
			(match) => match[1],
		);

		if (parameterNames.length === 0) {
			resolvedPaths.add(template);
			continue;
		}

		if (registeredDynamicRoutes.has(template)) continue;

		if (parameterNames.every((name) => name === "lang")) {
			for (const locale of supportedLocales) {
				let routePath = template;
				for (const parameter of parameterNames) {
					routePath = routePath.replace(`:${parameter}`, locale);
				}
				resolvedPaths.add(routePath);
			}
			continue;
		}

		const unsupportedParameters = parameterNames.filter(
			(name) => name !== "lang",
		);
		if (unsupportedParameters.length > 0) {
			throw new Error(
				`Prerender route contains unsupported or unregistered parameter(s) in "${template}": ${unsupportedParameters.join(", ")}`,
			);
		}
	}

	return [...resolvedPaths].sort((a, b) => {
		if (a === "/") return -1;
		if (b === "/") return 1;
		return a.localeCompare(b);
	});
}
