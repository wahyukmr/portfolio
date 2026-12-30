import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { HOME_CAPABILITY_ITEMS } from "../app/features/home/data/capabilities";
import en from "../app/lib/translations/en.json";
import id from "../app/lib/translations/id.json";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("Home capability evidence mapping", () => {
	it("uses unique capability keys", () => {
		const keys = HOME_CAPABILITY_ITEMS.map((item) => item.key);
		expect(new Set(keys).size).toBe(keys.length);
	});

	it("references a published EN/ID project for every capability", () => {
		for (const item of HOME_CAPABILITY_ITEMS) {
			for (const locale of ["en", "id"] as const) {
				const markdownPath = path.join(
					ROOT,
					"app",
					"content",
					"projects",
					item.projectSlug,
					`${locale}.md`,
				);
				expect(
					existsSync(markdownPath),
					`${item.key} must reference ${item.projectSlug}/${locale}.md`,
				).toBe(true);
			}
		}
	});

	it("has localized title and description copy for every capability", () => {
		for (const item of HOME_CAPABILITY_ITEMS) {
			for (const resource of [en, id]) {
				const copy = resource.home.capabilities.items[item.key];
				expect(copy.title.trim()).not.toBe("");
				expect(copy.description.trim()).not.toBe("");
			}
		}
	});

	it("keeps the capability-to-project mapping out of the route module", () => {
		const homeRoute = readFileSync(
			path.join(ROOT, "app/routes/home.tsx"),
			"utf8",
		);
		expect(homeRoute).toContain("HOME_CAPABILITY_ITEMS.map");
		expect(homeRoute).not.toContain('projectSlug: "cooknify"');
		expect(homeRoute).not.toContain(
			'projectSlug: "ecommerce-analytics-dashboard"',
		);
	});
});
