import { describe, expect, it } from "vitest";

import {
	parseMarkdownDocument,
	renderSafeMarkdown,
} from "../app/lib/content/markdown.ts";

describe("shared Markdown content infrastructure", () => {
	it("parses YAML frontmatter without imposing a domain schema", () => {
		const parsed = parseMarkdownDocument(
			'---\ntitle: "A blog entry"\ntags: [engineering, frontend]\n---\n\nBody text.',
			"blog/example/en.md",
		);

		expect(parsed.frontmatter).toEqual({
			title: "A blog entry",
			tags: ["engineering", "frontend"],
		});
		expect(parsed.content).toBe("Body text.");
	});

	it("rejects duplicate keys at the shared document boundary", () => {
		expect(() =>
			parseMarkdownDocument(
				"---\ntitle: First\ntitle: Second\n---\nBody",
				"blog/example/en.md",
			),
		).toThrow(/Invalid YAML frontmatter/);
	});

	it("escapes raw HTML in any content collection", () => {
		const html = renderSafeMarkdown(
			'<script>alert("unsafe")</script>',
			"blog/example/en.md",
		);

		expect(html).toContain("&lt;script&gt;");
		expect(html).not.toMatch(/<script\b/i);
	});

	it("keeps unsafe links inert", () => {
		const html = renderSafeMarkdown(
			"[unsafe](javascript:alert(1))",
			"blog/example/en.md",
		);

		expect(html).not.toMatch(/href="(?:javascript|data):/i);
		expect(html).toContain("unsafe");
	});

	it("requires same-origin root-relative raster assets for Markdown images", () => {
		const html = renderSafeMarkdown(
			"![A local diagram](/project-visuals/architecture.webp)",
			"blog/example/en.md",
		);

		expect(html).toContain(
			'<img src="/project-visuals/architecture.webp" alt="A local diagram"',
		);
		expect(html).toContain('loading="lazy" decoding="async"');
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
		"/project-visuals/%2fprivate.webp",
		"/project-visuals/diagram.webp?width=800",
		"/project-visuals/diagram.webp#preview",
		"/project-visuals/diagram.svg",
	])("rejects a non-local or ambiguous Markdown image source: %s", (source) => {
		expect(() =>
			renderSafeMarkdown(`![diagram](${source})`, "blog/example/en.md"),
		).toThrow(/same-origin root-relative raster image asset/);
	});
});
