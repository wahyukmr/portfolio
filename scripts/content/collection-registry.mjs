import { SUPPORTED_LANGS } from "../../app/lib/locale-config.ts";

/**
 * Build-time declaration for a localized, slug-addressable content collection.
 * Domain validation and generated application data remain owned by each feature.
 */
export const PROJECTS_COLLECTION = Object.freeze({
	id: "projects",
	label: "project",
	sourceDirectory: "app/content/projects",
	indexRoutePath: "/:lang/projects",
	routePath: "/:lang/projects/:slug",
	locales: Object.freeze([...SUPPORTED_LANGS]),
	slugPattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
	routeParams: Object.freeze({
		lang: "locale",
		slug: "slug",
	}),
});

/** Add another descriptor only when its route, schema and compiler exist. */
export const CONTENT_COLLECTIONS = Object.freeze([PROJECTS_COLLECTION]);
