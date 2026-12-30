import { describe, expect, it } from "vitest";

import {
	getLocalizedPathAlternates,
	isSupportedLang,
	LOCALE_PATH_POLICY,
	localizePathname,
	resolveInitialLanguage,
} from "../app/lib/locale-config";

describe("locale-invariant route paths", () => {
	it.each([
		["/en", "id", "/id"],
		["/id", "en", "/en"],
		["/en/about", "id", "/id/about"],
		["/id/projects/cooknify", "en", "/en/projects/cooknify"],
		["/projects/cooknify", "id", "/id/projects/cooknify"],
		["/", "id", "/id"],
	])("localizes %s to %s", (pathname, locale, expected) => {
		expect(localizePathname(pathname, locale as "en" | "id")).toBe(expected);
	});

	it("normalizes trailing slashes and duplicate separators", () => {
		expect(localizePathname("/en/projects/cooknify/", "id")).toBe(
			"/id/projects/cooknify",
		);
		expect(localizePathname("//en//about", "id")).toBe("/id/about");
	});

	it("declares locale-invariant slugs as the current content route policy", () => {
		expect(LOCALE_PATH_POLICY).toBe("locale-invariant-slugs");
	});

	it("builds all alternates from one locale-invariant route suffix", () => {
		expect(getLocalizedPathAlternates("/id/projects/cooknify")).toEqual({
			en: "/en/projects/cooknify",
			id: "/id/projects/cooknify",
			xDefault: "/en/projects/cooknify",
		});
	});
});

describe("supported locale resolution", () => {
	it("accepts only configured language codes", () => {
		expect(isSupportedLang("en")).toBe(true);
		expect(isSupportedLang("id")).toBe(true);
		expect(isSupportedLang("fr")).toBe(false);
		expect(isSupportedLang(undefined)).toBe(false);
	});

	it.each(["ID-id", "id-ID", "id", "id-custom"])(
		"resolves Indonesian browser locale %s",
		(browserLocale) => {
			expect(resolveInitialLanguage(undefined, browserLocale)).toBe("id");
		},
	);

	it.each(["en-US", "fr-FR", "ja-JP"])(
		"resolves non-Indonesian browser locale %s to English",
		(browserLocale) => {
			expect(resolveInitialLanguage(undefined, browserLocale)).toBe("en");
		},
	);

	it("prefers a supported stored language over browser language", () => {
		expect(resolveInitialLanguage("id", "en-US")).toBe("id");
		expect(resolveInitialLanguage("en", "id-ID")).toBe("en");
	});

	it("falls back to browser language when the stored preference is invalid", () => {
		expect(resolveInitialLanguage("fr", "id-ID")).toBe("id");
		expect(resolveInitialLanguage("invalid", "en-US")).toBe("en");
	});

	it("defaults to English when no valid preference is available", () => {
		expect(resolveInitialLanguage(null, null)).toBe("en");
		expect(resolveInitialLanguage("fr", "")).toBe("en");
		expect(resolveInitialLanguage(undefined, undefined)).toBe("en");
	});
});
