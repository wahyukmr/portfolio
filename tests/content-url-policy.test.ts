import { describe, expect, it } from "vitest";

import {
	getSafeMarkdownImageSrc,
	getSafeMarkdownLinkHref,
	isSafeExternalHttpUrl,
} from "../app/lib/content/url-policy.ts";

describe("Markdown link URL policy", () => {
	it.each([
		"/en/about",
		"../about",
		"#technical-approach",
		"https://example.com/project",
		"http://localhost:4173/preview",
		"mailto:hello@example.com",
		"tel:+62123456789",
	])("accepts supported link URL: %s", (value) => {
		expect(getSafeMarkdownLinkHref(value)).toBe(value);
	});

	it.each([
		"javascript:alert(1)",
		"data:text/html,hello",
		"vbscript:msgbox(1)",
		"file:///etc/passwd",
		"ftp://example.com/file",
		"//evil.example/path",
		"\\\\evil.example\\path",
		"https://user:secret@example.com/private",
		"https://@evil.example/private",
		"mailto:person@example.com?subject=%0D%0ABcc:attacker@example.com",
		"java\nscript:alert(1)",
	])("rejects unsafe or ambiguous link URL: %s", (value) => {
		expect(getSafeMarkdownLinkHref(value)).toBeUndefined();
	});
});

describe("project metadata external URL policy", () => {
	it.each(["https://example.com/demo", "http://localhost:4173/demo"])(
		"accepts an absolute HTTP(S) URL: %s",
		(value) => {
			expect(isSafeExternalHttpUrl(value)).toBe(true);
		},
	);

	it.each([
		"javascript:alert(1)",
		"data:text/html,hello",
		"file:///etc/passwd",
		"ftp://example.com/file",
		"/relative/path",
		"https://user:secret@example.com/demo",
		"https://@evil.example/demo",
		"https:\\\\evil.example\\demo",
		"https://example.com/demo\njavascript:alert(1)",
	])("rejects an unsafe or malformed external URL: %s", (value) => {
		expect(isSafeExternalHttpUrl(value)).toBe(false);
	});
});

describe("Markdown image URL policy", () => {
	it.each([
		"/project-visuals/architecture.webp",
		"/project-visuals/cover.png",
		"/project-visuals/diagram%20one.avif",
	])("accepts a root-relative raster asset: %s", (value) => {
		expect(getSafeMarkdownImageSrc(value)).toBe(value);
	});

	it.each([
		"https://images.example.com/diagram.webp",
		"http://images.example.com/diagram.webp",
		"//images.example.com/diagram.webp",
		"data:image/png;base64,AAAA",
		"blob:https://portfolio.invalid/asset",
		"images/diagram.webp",
		"/project-visuals/../private.webp",
		"/project-visuals/%2e%2e/private.webp",
		"/project-visuals/%252e%252e/private.webp",
		"/project-visuals/%2fprivate.webp",
		"/project-visuals/diagram.webp?width=800",
		"/project-visuals/diagram.webp#preview",
		"/project-visuals/diagram.svg",
		"/project-visuals/diagram.html",
		"/project-visuals\\\\diagram.webp",
	])("rejects a remote, non-raster, or ambiguous image URL: %s", (value) => {
		expect(getSafeMarkdownImageSrc(value)).toBeUndefined();
	});
});
