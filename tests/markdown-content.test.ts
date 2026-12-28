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

	it("keeps unsafe links and images inert", () => {
		const html = renderSafeMarkdown(
			"[unsafe](javascript:alert(1))\n\n![unsafe](data:image/svg+xml,<svg>)",
			"blog/example/en.md",
		);

		expect(html).not.toMatch(/href="(?:javascript|data):/i);
		expect(html).not.toMatch(/src="(?:javascript|data):/i);
	});
});
