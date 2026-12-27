import { describe, expect, it } from "vitest";

import {
	getHtmlTagAttributes,
	parseHtmlAttributes,
} from "../scripts/lib/html-attributes.mjs";

describe("static HTML attribute parsing", () => {
	it("reads attributes independently of serialization order", () => {
		const attributes = parseHtmlAttributes(
			'<link rel="alternate" href="https://example.com/en" hreflang="en" />',
		);
		expect(attributes).toEqual({
			rel: "alternate",
			href: "https://example.com/en",
			hreflang: "en",
		});
	});

	it("supports single- and double-quoted values", () => {
		expect(
			parseHtmlAttributes("<meta NAME='description' content=\"A site\">"),
		).toEqual({ name: "description", content: "A site" });
	});

	it("normalizes attribute names case-insensitively", () => {
		expect(
			parseHtmlAttributes(
				'<LINK REL="alternate" HREF="https://example.com/id" HREFLANG="id">',
			),
		).toEqual({
			rel: "alternate",
			href: "https://example.com/id",
			hreflang: "id",
		});
	});

	it("uses the last occurrence when duplicate attributes are present", () => {
		expect(parseHtmlAttributes('<meta name="first" name="last">')).toEqual({
			name: "last",
		});
	});

	it("ignores tags other than the requested element", () => {
		const html =
			'<meta property="og:url" content="https://example.com/en"><link rel="canonical" href="https://example.com/en">';
		expect(getHtmlTagAttributes(html, "link")).toHaveLength(1);
		expect(getHtmlTagAttributes(html, "meta")).toHaveLength(1);
	});

	it("matches tag names case-insensitively", () => {
		const links = getHtmlTagAttributes(
			'<LINK REL="alternate" HREF="https://example.com/en" HREFLANG="en">',
			"link",
		);
		expect(links).toHaveLength(1);
		expect(links[0]).toMatchObject({ hreflang: "en" });
	});

	it("does not match a longer tag name", () => {
		const html = '<linker href="ignored"><link href="included">';
		expect(getHtmlTagAttributes(html, "link")).toEqual([{ href: "included" }]);
	});

	it("reads the language attribute from the document element", () => {
		expect(
			getHtmlTagAttributes('<!doctype html><html lang="id">', "html"),
		).toEqual([{ lang: "id" }]);
	});

	it("returns an empty array when no matching tag exists", () => {
		expect(getHtmlTagAttributes("<main><p>Content</p></main>", "meta")).toEqual(
			[],
		);
	});
});
