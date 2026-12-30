import { describe, expect, it } from "vitest";

import {
	getProjectSocialCard,
	getProjectSocialCardSlugs,
} from "../app/features/projects/seo/social-cards";

const supportedLocales = ["en", "id"] as const;

describe("Projects social-card metadata ownership", () => {
	it("keeps one localized card definition per published project", () => {
		expect([...getProjectSocialCardSlugs()].sort()).toEqual([
			"cooknify",
			"ecommerce-analytics-dashboard",
		]);
	});

	it.each(supportedLocales)(
		"provides complete, versioned cards for %s",
		(locale) => {
			for (const slug of getProjectSocialCardSlugs()) {
				const card = getProjectSocialCard(slug, locale);
				expect(card).toBeDefined();
				expect(card?.path).toMatch(/^\/social\/[a-z0-9-]+-v\d+\.jpg$/);
				expect(card?.type).toBe("image/jpeg");
				expect(card?.alt.trim()).not.toBe("");
			}
		},
	);

	it("returns no feature-specific card for an unknown project", () => {
		expect(getProjectSocialCard("unknown-project", "en")).toBeUndefined();
	});

	it("does not expose mutable registry state", () => {
		const slugs = getProjectSocialCardSlugs();
		const card = getProjectSocialCard("cooknify", "en");

		expect(Object.isFrozen(slugs)).toBe(true);
		expect(slugs).toEqual(expect.arrayContaining(["cooknify"]));
		expect(card).toBeDefined();
		expect(Object.isFrozen(card)).toBe(true);
	});
});
