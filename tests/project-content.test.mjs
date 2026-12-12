import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
	parseProjectMarkdown,
	renderProjectMarkdown,
} from "../app/lib/project-content.ts";
import {
	isSupportedLang,
	normalizeSiteUrl,
	PRODUCTION_SITE_URL,
	resolveInitialLanguage,
	resolveSiteUrl,
} from "../app/lib/site-config.ts";

function frontmatter(metadata, body = "") {
	return `---\n${metadata}\n---\n\n${body}`;
}

const requiredMetadata = [
	"title: Sample project",
	"summary: A short summary",
	"status: study-case",
	"role: Independent study case",
	"contribution: Built the sample interface",
].join("\n");

function readProject(slug, lang) {
	const filePath = fileURLToPath(
		new URL(`../app/content/projects/${slug}/${lang}.md`, import.meta.url),
	);
	const raw = readFileSync(filePath, "utf8");
	return parseProjectMarkdown(raw, filePath);
}

test("parses YAML block arrays and validates editorial metadata", () => {
	const parsed = parseProjectMarkdown(
		frontmatter(
			`${requiredMetadata}\nfeatured: true\ntags:\n  - React\n  - TypeScript`,
		),
		"sample/en.md",
	);

	assert.deepEqual(parsed.data.tags, ["React", "TypeScript"]);
	assert.equal(parsed.data.featured, true);
	assert.equal(parsed.data.status, "study-case");
	assert.equal(parsed.data.role, "Independent study case");
});

test("defaults featured to false and tags to an empty array", () => {
	const parsed = parseProjectMarkdown(
		frontmatter(requiredMetadata),
		"sample/en.md",
	);

	assert.equal(parsed.data.featured, false);
	assert.deepEqual(parsed.data.tags, []);
});

test("rejects duplicate YAML keys", () => {
	assert.throws(
		() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ntitle: Duplicate`),
				"sample/en.md",
			),
		/Invalid YAML frontmatter/,
	);
});

test("rejects unknown metadata fields", () => {
	assert.throws(
		() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\nunknownField: not-supported`),
				"sample/en.md",
			),
		/Invalid project metadata/,
	);
});

test("rejects unsafe schemes in project metadata URLs", () => {
	assert.throws(
		() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ndemoUrl: "javascript:alert(1)"`),
				"sample/en.md",
			),
		/Invalid project metadata/,
	);
});

test("rejects malformed project metadata URLs", () => {
	assert.throws(
		() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ndemoUrl: "not a URL"`),
				"sample/en.md",
			),
		/Invalid project metadata/,
	);
});

test("rejects project statuses outside the blueprint vocabulary", () => {
	const invalidMetadata = requiredMetadata.replace("study-case", "client-work");

	assert.throws(
		() => parseProjectMarkdown(frontmatter(invalidMetadata), "sample/en.md"),
		/Invalid project metadata/,
	);
});

test("renders raw HTML as escaped text", () => {
	const html = renderProjectMarkdown(
		'<script>alert("x")</script>',
		"sample/en.md",
	);

	assert.match(html, /&lt;script&gt;/);
	assert.doesNotMatch(html, /<script>/);
});

test("does not render links with unsafe URL protocols", () => {
	const html = renderProjectMarkdown(
		"[run this](javascript:alert(1))",
		"sample/en.md",
	);

	assert.doesNotMatch(html, /javascript:/i);
	assert.doesNotMatch(html, /href=/i);
	assert.match(html, /run this/);
});

test("renders safe autolinks with an escaped label", () => {
	const html = renderProjectMarkdown("https://example.com", "sample/en.md");

	assert.match(
		html,
		/<a href="https:\/\/example\.com">https:\/\/example\.com<\/a>/,
	);
});

test("does not render images with unsafe URL protocols", () => {
	const html = renderProjectMarkdown(
		"![unsafe image](javascript:alert(1))",
		"sample/en.md",
	);

	assert.doesNotMatch(html, /javascript:/i);
	assert.doesNotMatch(html, /<img\b/i);
	assert.match(html, /unsafe image/);
});

test("accepts only the published language codes", () => {
	assert.equal(isSupportedLang("en"), true);
	assert.equal(isSupportedLang("id"), true);
	assert.equal(isSupportedLang("fr"), false);
});

test("normalizes a valid site origin", () => {
	assert.equal(
		normalizeSiteUrl("https://portfolio.example/"),
		"https://portfolio.example",
	);
});

test("rejects a site URL containing a path", () => {
	assert.throws(
		() => normalizeSiteUrl("https://portfolio.example/portfolio"),
		/origin/,
	);
});

test("uses the confirmed production origin when no local override is provided", () => {
	assert.equal(resolveSiteUrl({ isNetlifyBuild: false }), PRODUCTION_SITE_URL);
});

test("uses the configured local origin when provided", () => {
	assert.equal(
		resolveSiteUrl({
			isNetlifyBuild: false,
			localUrl: "https://preview.example/",
		}),
		"https://preview.example",
	);
});

test("rejects a Netlify primary URL that differs from the confirmed production origin", () => {
	assert.throws(
		() =>
			resolveSiteUrl({
				isNetlifyBuild: true,
				netlifyUrl: "https://deploy-preview-12--wahyukmr.netlify.app",
			}),
		/primary URL mismatch/,
	);
});

test("prefers a supported stored language over the browser language", () => {
	assert.equal(resolveInitialLanguage("id", "en-US"), "id");
	assert.equal(resolveInitialLanguage("en", "id-ID"), "en");
});

test("falls back to the browser language when the stored language is invalid", () => {
	assert.equal(resolveInitialLanguage("fr", "id-ID"), "id");
	assert.equal(resolveInitialLanguage("invalid", "en-US"), "en");
});

test("defaults to English when no valid language preference is available", () => {
	assert.equal(resolveInitialLanguage(null, null), "en");
	assert.equal(resolveInitialLanguage("fr", ""), "en");
});

test("requires descriptive metadata for every published project", () => {
	const projectDirectory = fileURLToPath(
		new URL("../app/content/projects/", import.meta.url),
	);
	const slugs = readdirSync(projectDirectory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name);

	assert.ok(slugs.length > 0, "at least one project must be published");

	for (const slug of slugs) {
		for (const lang of ["en", "id"]) {
			const filePath = join(projectDirectory, slug, `${lang}.md`);
			const { data } = parseProjectMarkdown(
				readFileSync(filePath, "utf8"),
				filePath,
			);

			assert.ok(data.status, `${slug}/${lang} must define status`);
			assert.ok(data.role, `${slug}/${lang} must define role`);
			assert.ok(data.contribution, `${slug}/${lang} must define contribution`);
			if (data.cover) {
				assert.ok(data.coverAlt, `${slug}/${lang} cover must have alt text`);
				assert.ok(
					data.coverKind,
					`${slug}/${lang} cover must declare its type`,
				);
			}
		}
	}
});

test("keeps E-commerce Analytics Dashboard featured and CookNify supporting", () => {
	for (const lang of ["en", "id"]) {
		const ead = readProject("ecommerce-analytics-dashboard", lang);
		const cooknify = readProject("cooknify", lang);

		assert.equal(ead.data.featured, true);
		assert.equal(cooknify.data.featured, false);
		assert.equal(ead.data.status, "study-case");
		assert.equal(cooknify.data.status, "study-case");
	}
});

test("requires descriptive alt text and a declared kind for every cover", () => {
	assert.throws(
		() =>
			parseProjectMarkdown(
				frontmatter(
					`${requiredMetadata}\ncover: ./cover.webp\ncoverKind: illustration`,
				),
				"sample/en.md",
			),
		/coverAlt/,
	);

	assert.throws(
		() =>
			parseProjectMarkdown(
				frontmatter(
					`${requiredMetadata}\ncover: ./cover.webp\ncoverAlt: A dashboard illustration`,
				),
				"sample/en.md",
			),
		/coverKind/,
	);

	assert.throws(
		() =>
			parseProjectMarkdown(
				frontmatter(`${requiredMetadata}\ncoverAlt: An orphaned description`),
				"sample/en.md",
			),
		/cover/,
	);

	const valid = parseProjectMarkdown(
		frontmatter(
			`${requiredMetadata}\ncover: ./cover.webp\ncoverAlt: A dashboard illustration\ncoverKind: illustration`,
		),
		"sample/en.md",
	);
	assert.equal(valid.data.coverKind, "illustration");
});
