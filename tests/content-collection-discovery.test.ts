import {
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
	discoverLocalizedContentEntries,
	expandLocalizedCollectionPaths,
} from "../scripts/content/collection-discovery.mjs";
import { PROJECTS_COLLECTION } from "../scripts/content/collection-registry.mjs";
import { buildPrerenderPaths } from "../scripts/content/prerender-routes.mjs";

const temporaryRoots = new Set<string>();

function createCollectionFixture() {
	const root = mkdtempSync(path.join(os.tmpdir(), "portfolio-collection-"));
	temporaryRoots.add(root);
	const contentRoot = path.join(root, PROJECTS_COLLECTION.sourceDirectory);
	const firstEntry = path.join(contentRoot, "alpha-project");
	const secondEntry = path.join(contentRoot, "beta-project");
	mkdirSync(firstEntry, { recursive: true });
	mkdirSync(secondEntry, { recursive: true });

	for (const entry of [firstEntry, secondEntry]) {
		for (const locale of PROJECTS_COLLECTION.locales) {
			writeFileSync(
				path.join(entry, `${locale}.md`),
				`---\ntitle: ${locale}\n---\n`,
			);
		}
	}

	return { root, contentRoot, firstEntry, secondEntry };
}

afterEach(() => {
	for (const root of temporaryRoots) {
		rmSync(root, { recursive: true, force: true });
	}
	temporaryRoots.clear();
});

describe("localized content collection discovery", () => {
	it("discovers localized entries in deterministic slug and locale order", () => {
		const { root } = createCollectionFixture();
		const entries = discoverLocalizedContentEntries({
			root,
			collection: PROJECTS_COLLECTION,
		});

		expect(entries.map(({ slug, locale }) => `${slug}:${locale}`)).toEqual([
			"alpha-project:en",
			"alpha-project:id",
			"beta-project:en",
			"beta-project:id",
		]);
	});

	it("expands collection route parameters from entry metadata", () => {
		const { root } = createCollectionFixture();
		const entries = discoverLocalizedContentEntries({
			root,
			collection: PROJECTS_COLLECTION,
		});

		expect(
			expandLocalizedCollectionPaths({
				collection: PROJECTS_COLLECTION,
				entries,
			}),
		).toEqual([
			"/en/projects/alpha-project",
			"/en/projects/beta-project",
			"/id/projects/alpha-project",
			"/id/projects/beta-project",
		]);
	});

	it("rejects a missing locale file", () => {
		const { root, firstEntry } = createCollectionFixture();
		rmSync(path.join(firstEntry, "id.md"));

		expect(() =>
			discoverLocalizedContentEntries({
				root,
				collection: PROJECTS_COLLECTION,
			}),
		).toThrow(/Missing id\.md for project alpha-project/);
	});

	it("rejects unsupported Markdown language files", () => {
		const { root, firstEntry } = createCollectionFixture();
		writeFileSync(path.join(firstEntry, "fr.md"), "---\n---\n");

		expect(() =>
			discoverLocalizedContentEntries({
				root,
				collection: PROJECTS_COLLECTION,
			}),
		).toThrow(/Unsupported project language file.*fr\.md/);
	});

	it("rejects invalid slugs before resolving localized files", () => {
		const { root, contentRoot } = createCollectionFixture();
		const invalidEntry = path.join(contentRoot, "Not-valid");
		mkdirSync(invalidEntry);

		expect(() =>
			discoverLocalizedContentEntries({
				root,
				collection: PROJECTS_COLLECTION,
			}),
		).toThrow(/Invalid project directory name: Not-valid/);
	});

	it.skipIf(process.platform === "win32")(
		"rejects collection-entry symlinks",
		() => {
			const { root, contentRoot } = createCollectionFixture();
			const outsideEntry = path.join(root, "outside-entry");
			mkdirSync(outsideEntry);
			for (const locale of PROJECTS_COLLECTION.locales) {
				writeFileSync(path.join(outsideEntry, `${locale}.md`), "---\n---\n");
			}
			symlinkSync(outsideEntry, path.join(contentRoot, "linked-entry"), "dir");

			expect(() =>
				discoverLocalizedContentEntries({
					root,
					collection: PROJECTS_COLLECTION,
				}),
			).toThrow(/Project content directories must not be symbolic links/);
		},
	);

	it("rejects unresolved route parameters instead of emitting malformed URLs", () => {
		const { root } = createCollectionFixture();
		const entries = discoverLocalizedContentEntries({
			root,
			collection: PROJECTS_COLLECTION,
		});

		expect(() =>
			expandLocalizedCollectionPaths({
				collection: {
					...PROJECTS_COLLECTION,
					routePath: "/:lang/projects/:slug/:revision",
				},
				entries,
			}),
		).toThrow(/cannot resolve route parameter ":revision"/);
	});
});

describe("static route expansion", () => {
	const routeTemplates = [
		"/",
		"/:lang",
		"/:lang/about",
		"/:lang/projects",
		"/:lang/projects/:slug",
	];

	it("builds static and localized collection routes from one registry", () => {
		const { root } = createCollectionFixture();
		const paths = buildPrerenderPaths({
			root,
			routeTemplates,
			requiredStaticRouteTemplates: ["/", "/:lang", "/:lang/about"],
			collections: [PROJECTS_COLLECTION],
			supportedLocales: PROJECTS_COLLECTION.locales,
		});

		expect(paths).toEqual([
			"/",
			"/en",
			"/en/about",
			"/en/projects",
			"/en/projects/alpha-project",
			"/en/projects/beta-project",
			"/id",
			"/id/about",
			"/id/projects",
			"/id/projects/alpha-project",
			"/id/projects/beta-project",
		]);
	});

	it("requires every registered collection to cover all supported site locales", () => {
		expect(() =>
			buildPrerenderPaths({
				routeTemplates,
				collections: [
					{
						...PROJECTS_COLLECTION,
						locales: ["en"],
					},
				],
				supportedLocales: ["en", "id"],
			}),
		).toThrow(/locale configuration must match the supported site locales/);
	});

	it("fails when a registered collection route is missing from the route tree", () => {
		const { root } = createCollectionFixture();
		expect(() =>
			buildPrerenderPaths({
				root,
				routeTemplates: routeTemplates.filter(
					(template) => template !== PROJECTS_COLLECTION.routePath,
				),
				collections: [PROJECTS_COLLECTION],
				supportedLocales: PROJECTS_COLLECTION.locales,
			}),
		).toThrow(/route template that is missing from app\/routes.ts/);
	});

	it("fails on unregistered dynamic route parameters", () => {
		expect(() =>
			buildPrerenderPaths({
				routeTemplates: ["/", "/:lang", "/:lang/articles/:articleId"],
				collections: [],
				supportedLocales: PROJECTS_COLLECTION.locales,
			}),
		).toThrow(/unsupported or unregistered parameter/);
	});

	it("fails when a required static template is missing", () => {
		expect(() =>
			buildPrerenderPaths({
				routeTemplates: ["/", "/:lang"],
				requiredStaticRouteTemplates: ["/:lang/about"],
				collections: [],
				supportedLocales: PROJECTS_COLLECTION.locales,
			}),
		).toThrow(/Required prerender route template is missing/);
	});
});
