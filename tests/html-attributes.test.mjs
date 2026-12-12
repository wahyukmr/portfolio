import assert from "node:assert/strict";
import test from "node:test";

import { getHtmlTagAttributes } from "../scripts/html-attributes.mjs";

test("reads hreflang alternates when React serializes href before hreflang", () => {
	const html =
		'<link rel="alternate" href="https://wahyukmr.netlify.app/en" hreflang="en" />';
	const links = getHtmlTagAttributes(html, "link");

	assert.deepEqual(links, [
		{
			rel: "alternate",
			href: "https://wahyukmr.netlify.app/en",
			hreflang: "en",
		},
	]);
});

test("reads hreflang alternates when attributes use another order", () => {
	const html =
		'<link hreflang="id" rel="alternate" href="https://wahyukmr.netlify.app/id">';
	const links = getHtmlTagAttributes(html, "link");

	assert.equal(links[0].hreflang, "id");
	assert.equal(links[0].href, "https://wahyukmr.netlify.app/id");
	assert.equal(links[0].rel, "alternate");
});

test("matches tag and attribute names case-insensitively", () => {
	const html =
		'<LINK REL="alternate" HREF="https://wahyukmr.netlify.app/en" HREFLANG="en">';
	const links = getHtmlTagAttributes(html, "link");

	assert.equal(links.length, 1);
	assert.equal(links[0].hreflang, "en");
});

test("ignores tags other than the requested element", () => {
	const html =
		'<meta property="og:url" content="https://wahyukmr.netlify.app/en"><link rel="canonical" href="https://wahyukmr.netlify.app/en">';

	assert.equal(getHtmlTagAttributes(html, "link").length, 1);
	assert.equal(getHtmlTagAttributes(html, "meta").length, 1);
});
