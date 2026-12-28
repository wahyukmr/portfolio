import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
	parseProjectMarkdown,
	renderProjectMarkdown,
} from "../app/features/projects/content/project-content.ts";
import {
	isSupportedLang,
	normalizeSiteUrl,
	PRODUCTION_SITE_URL,
	resolveInitialLanguage,
	resolveSiteUrl,
} from "../app/lib/site-config.ts";

function frontmatter(metadata: string, body: string = ""): string {
	return `---\n${metadata}\n---\n\n${body}`;
}

const requiredMetadata = [
	"title: Sample project",
	"summary: A short summary",
	"status: study-case",
	"role: Independent study case",
	"contribution: Built the sample interface",
].join("\n");

function readProject(slug: string, lang: string) {
	const filePath = fileURLToPath(
		new URL(`../app/content/projects/${slug}/${lang}.md`, import.meta.url),
	);
	return parseProjectMarkdown(readFileSync(filePath, "utf8"), filePath);
}

describe("project Markdown parsing and validation", () => {
	it("parses YAML block arrays and validates editorial metadata", () => {
		const parsed = parseProjectMarkdown(
			frontmatter(
				`${requiredMetadata}\nfeatured: true\ntags:\n  - React\n  - TypeScript`,
			),
			"sample/en.md",
		);

		expect(parsed.data.tags).toEqual(["React", "TypeScript"]);
		expect(parsed.data.featured).toBe(true);
		expect(parsed.data.status).toBe("study-case");
		expect(parsed.data.role).toBe("Independent study case");
	});

	it("accepts a UTF-8 BOM and Windows CRLF frontmatter", () => {
		const source = `\uFEFF---\r\n${requiredMetadata}\r\n---\r\n\r\nBody`;
		const parsed = parseProjectMarkdown(source, "sample/en.md");
		expect(parsed.data.title).toBe("Sample project");
		expect(parsed.content).toBe("Body");
	});

	it("defaults featured to false and tags to an empty array", () => {
		const parsed = parseProjectMarkdown(
			frontmatter(requiredMetadata),
			"sample/en.md",
		);
		expect(parsed.data.featured).toBe(false);
		expect(parsed.data.tags).toEqual([]);
	});

	it.each([
		["missing opening delimiter", `${requiredMetadata}\n---\nBody`],
		["missing closing delimiter", `---\n${requiredMetadata}\nBody`],
		["empty frontmatter", "---\n---\nBody"],
	])("rejects %s", (_description, source) => {
		expect(() => parseProjectMarkdown(source, "sample/en.md")).toThrow(
			/Missing or malformed YAML frontmatter|Invalid project metadata/,
		);
	});

	it("rejects malformed YAML syntax", () => {
		expect(() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ntags: [React, TypeScript`),
				"sample/en.md",
			),
		).toThrow(/Invalid YAML frontmatter/);
	});

	it("rejects duplicate YAML keys", () => {
		expect(() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ntitle: Duplicate`),
				"sample/en.md",
			),
		).toThrow(/Invalid YAML frontmatter/);
	});

	it("trims editorial strings before returning validated metadata", () => {
		const metadata = requiredMetadata.replace(
			"title: Sample project",
			'title: "  Sample project  "',
		);
		const parsed = parseProjectMarkdown(frontmatter(metadata), "sample/en.md");
		expect(parsed.data.title).toBe("Sample project");
	});

	it.each([
		["missing title", requiredMetadata.replace("title: Sample project\n", "")],
		[
			"missing summary",
			requiredMetadata.replace("summary: A short summary\n", ""),
		],
		["missing status", requiredMetadata.replace("status: study-case\n", "")],
		[
			"missing role",
			requiredMetadata.replace("role: Independent study case\n", ""),
		],
		[
			"missing contribution",
			requiredMetadata.replace("contribution: Built the sample interface", ""),
		],
	])("rejects missing required metadata: %s", (_label, metadata) => {
		expect(() =>
			parseProjectMarkdown(frontmatter(metadata), "sample/en.md"),
		).toThrow(/Invalid project metadata/);
	});

	it.each(["null", "[]", '"text"', "42"])(
		"rejects a non-object YAML document: %s",
		(value) => {
			expect(() =>
				parseProjectMarkdown(frontmatter(value), "sample/en.md"),
			).toThrow(/Invalid project metadata/);
		},
	);

	it("rejects unknown metadata fields because the schema is strict", () => {
		expect(() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\nunknownField: not-supported`),
				"sample/en.md",
			),
		).toThrow(/Invalid project metadata/);
	});

	it.each([
		[
			"empty title",
			requiredMetadata.replace("title: Sample project", 'title: " "'),
		],
		[
			"number summary",
			requiredMetadata.replace("summary: A short summary", "summary: 42"),
		],
		["string boolean", `${requiredMetadata}\nfeatured: "true"`],
		["non-string tag", `${requiredMetadata}\ntags:\n  - React\n  - 42`],
		["empty tag", `${requiredMetadata}\ntags: ["React", " "]`],
		["invalid status", requiredMetadata.replace("study-case", "client-work")],
	])("rejects invalid metadata: %s", (_description, metadata) => {
		expect(() =>
			parseProjectMarkdown(frontmatter(metadata), "sample/en.md"),
		).toThrow(/Invalid project metadata/);
	});

	it.each(["study-case", "in-progress", "completed"])(
		"accepts the supported status %s",
		(status) => {
			const metadata = requiredMetadata.replace("study-case", status);
			expect(
				parseProjectMarkdown(frontmatter(metadata), "sample/en.md").data.status,
			).toBe(status);
		},
	);

	it.each(["https://example.com/demo", "http://localhost:4173/demo"])(
		"accepts an HTTP(S) metadata URL: %s",
		(url) => {
			const parsed = parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ndemoUrl: ${JSON.stringify(url)}`),
				"sample/en.md",
			);
			expect(parsed.data.demoUrl).toBe(url);
		},
	);

	it.each([
		"javascript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"file:///etc/passwd",
		"ftp://example.com/file",
		"https://user:secret@example.com/demo",
		"not a URL",
		"/relative/path",
	])("rejects unsafe or malformed metadata URL: %s", (url) => {
		expect(() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ndemoUrl: ${JSON.stringify(url)}`),
				"sample/en.md",
			),
		).toThrow(/Invalid project metadata/);
	});

	it("requires coverAlt and coverKind when a cover is specified", () => {
		expect(() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ncover: ./cover.webp`),
				"sample/en.md",
			),
		).toThrow(/coverAlt/);
		expect(() =>
			parseProjectMarkdown(
				frontmatter(
					`${requiredMetadata}\ncover: ./cover.webp\ncoverAlt: A dashboard cover`,
				),
				"sample/en.md",
			),
		).toThrow(/coverKind/);
	});

	it("rejects orphaned coverAlt and coverKind metadata", () => {
		expect(() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ncoverAlt: An orphaned description`),
				"sample/en.md",
			),
		).toThrow(/cover/);
		expect(() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ncoverKind: screenshot`),
				"sample/en.md",
			),
		).toThrow(/cover/);
	});
});

describe("project Markdown rendering and URL safety", () => {
	it("renders raw HTML as escaped text", () => {
		const html = renderProjectMarkdown(
			'<script>alert("x")</script><img src=x onerror="alert(1)">',
			"sample/en.md",
		);
		expect(html).toContain("&lt;script&gt;");
		expect(html).toContain("&lt;img");
		expect(html).not.toMatch(/<script\b|<img\b[^>]*onerror/i);
	});

	it.each([
		"javascript:alert(1)",
		"data:text/html,hello",
		"vbscript:msgbox(1)",
		"java\nscript:alert(1)",
		"//evil.example/path",
		"\\\\evil.example\\path",
		"https://user:secret@example.com/private",
	])("does not render links with unsafe URL %s", (url) => {
		const html = renderProjectMarkdown(`[open link](${url})`, "sample/en.md");
		expect(html).not.toContain("href=");
		expect(html).not.toMatch(/(?:javascript|data|vbscript):/i);
		expect(html).toContain("open link");
	});

	it.each([
		"https://example.com/path",
		"http://example.com/path",
		"mailto:hello@example.com",
		"tel:+62123456789",
		"../about",
	])("renders an allowed Markdown link: %s", (url) => {
		const html = renderProjectMarkdown(`[safe](${url})`, "sample/en.md");
		expect(html).toContain(`href="${url}"`);
	});

	it("renders safe autolinks with an escaped label", () => {
		const html = renderProjectMarkdown("https://example.com", "sample/en.md");
		expect(html).toMatch(
			/<a href="https:\/\/example\.com">https:\/\/example\.com<\/a>/,
		);
	});

	it.each([
		"javascript:alert(1)",
		"data:image/svg+xml,<svg/onload=alert(1)>",
		"//evil.example/image.png",
		"https://user:secret@example.com/private.png",
	])("does not render images with unsafe URL %s", (url) => {
		const html = renderProjectMarkdown(
			`![unsafe image](${url})`,
			"sample/en.md",
		);
		expect(html).not.toMatch(/<img\b/i);
		expect(html).not.toMatch(/(?:javascript|data):/i);
		expect(html).toContain("unsafe image");
	});

	it("renders safe images and escapes alt/title attributes", () => {
		const html = renderProjectMarkdown(
			'![cover & details](https://example.com/cover.png "A \\"quoted\\" title")',
			"sample/en.md",
		);
		expect(html).toContain('src="https://example.com/cover.png"');
		expect(html).toContain('alt="cover &amp; details"');
		expect(html).toContain('loading="lazy"');
	});

	it("retains GitHub-flavored Markdown tables and lists", () => {
		const html = renderProjectMarkdown(
			"| A | B |\n| - | - |\n| 1 | 2 |\n\n- one\n- two",
			"sample/en.md",
		);
		expect(html).toContain("<table>");
		expect(html).toContain("<tbody>");
		expect(html).toContain("<ul>");
	});
});

describe("site configuration and locale resolution", () => {
	it("accepts only the published language codes", () => {
		expect(isSupportedLang("en")).toBe(true);
		expect(isSupportedLang("id")).toBe(true);
		expect(isSupportedLang("fr")).toBe(false);
		expect(isSupportedLang(undefined)).toBe(false);
	});

	it("normalizes valid HTTPS and local HTTP origins", () => {
		expect(normalizeSiteUrl("https://portfolio.example/")).toBe(
			"https://portfolio.example",
		);
		expect(normalizeSiteUrl("http://localhost:4173/")).toBe(
			"http://localhost:4173",
		);
		expect(normalizeSiteUrl("http://127.0.0.1:3000")).toBe(
			"http://127.0.0.1:3000",
		);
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

	it("uses the confirmed production origin when no local override is provided", () => {
		expect(resolveSiteUrl({ isNetlifyBuild: false })).toBe(PRODUCTION_SITE_URL);
	});

	it("uses the configured local origin when provided", () => {
		expect(
			resolveSiteUrl({
				isNetlifyBuild: false,
				localUrl: "https://preview.example/",
			}),
		).toBe("https://preview.example");
	});

	it("rejects a Netlify URL that differs from the confirmed production origin", () => {
		expect(() =>
			resolveSiteUrl({
				isNetlifyBuild: true,
				netlifyUrl: "https://deploy-preview-12--wahyukmr.netlify.app",
			}),
		).toThrow(/primary URL mismatch/);
	});

	it("accepts the confirmed Netlify production origin", () => {
		expect(
			resolveSiteUrl({
				isNetlifyBuild: true,
				netlifyUrl: PRODUCTION_SITE_URL,
			}),
		).toBe(PRODUCTION_SITE_URL);
	});

	it("prefers a supported stored language over browser language", () => {
		expect(resolveInitialLanguage("id", "en-US")).toBe("id");
		expect(resolveInitialLanguage("en", "id-ID")).toBe("en");
	});

	it("falls back to browser language when the stored preference is invalid", () => {
		expect(resolveInitialLanguage("fr", "id-ID")).toBe("id");
		expect(resolveInitialLanguage("invalid", "en-US")).toBe("en");
	});

	it("defaults to English when no valid language preference is available", () => {
		expect(resolveInitialLanguage(null, null)).toBe("en");
		expect(resolveInitialLanguage("fr", "")).toBe("en");
		expect(resolveInitialLanguage(undefined, undefined)).toBe("en");
	});
});

describe("published project content quality", () => {
	const projectDirectory = fileURLToPath(
		new URL("../app/content/projects/", import.meta.url),
	);
	const slugs = readdirSync(projectDirectory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();

	it("contains at least one published project", () => {
		expect(slugs.length).toBeGreaterThan(0);
	});

	it("provides validated editorial metadata for every supported locale", () => {
		for (const slug of slugs) {
			for (const lang of ["en", "id"]) {
				const filePath = join(projectDirectory, slug, `${lang}.md`);
				const { data } = parseProjectMarkdown(
					readFileSync(filePath, "utf8"),
					filePath,
				);
				expect(data.status, `${slug}/${lang} status`).toBeTruthy();
				expect(data.role, `${slug}/${lang} role`).toBeTruthy();
				expect(data.contribution, `${slug}/${lang} contribution`).toBeTruthy();
				if (data.cover) {
					expect(data.coverAlt, `${slug}/${lang} cover alt`).toBeTruthy();
					expect(data.coverKind, `${slug}/${lang} cover kind`).toBeTruthy();
				}
			}
		}
	});

	it("keeps the analytics dashboard featured and CookNify supporting", () => {
		for (const lang of ["en", "id"]) {
			const dashboard = readProject("ecommerce-analytics-dashboard", lang);
			const cooknify = readProject("cooknify", lang);
			expect(dashboard.data.featured).toBe(true);
			expect(cooknify.data.featured).toBe(false);
			expect(dashboard.data.status).toBe("study-case");
			expect(cooknify.data.status).toBe("study-case");
		}
	});
});
