import { marked } from "marked";
import { parseDocument } from "yaml";

import {
	getSafeMarkdownImageSrc,
	getSafeMarkdownLinkHref,
} from "./url-policy.ts";

export interface MarkdownDocument {
	frontmatter: unknown;
	content: string;
}

function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (character) => {
		const entities: Record<string, string> = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;",
		};
		return entities[character] ?? character;
	});
}

function extractFrontmatter(raw: string, sourcePath: string) {
	const source = raw.replace(/^\uFEFF/, "");
	const match = source.match(
		/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n\r?\n|\r?\n|$)([\s\S]*)$/,
	);

	if (!match) {
		throw new Error(
			`Missing or malformed YAML frontmatter in content document: ${sourcePath}`,
		);
	}

	return { yaml: match[1], content: match[2] };
}

/** Parse a localized Markdown document without imposing a collection schema. */
export function parseMarkdownDocument(
	raw: string,
	sourcePath: string,
): MarkdownDocument {
	const { yaml, content } = extractFrontmatter(raw, sourcePath);
	const document = parseDocument(yaml, {
		prettyErrors: true,
		uniqueKeys: true,
	});

	if (document.errors.length > 0) {
		const messages = document.errors.map((error) => error.message).join("; ");
		throw new Error(`Invalid YAML frontmatter in ${sourcePath}: ${messages}`);
	}

	let frontmatter: unknown;
	try {
		frontmatter = document.toJS();
	} catch (error) {
		const message =
			error instanceof Error ? error.message : "Unknown YAML error";
		throw new Error(
			`Unable to read YAML frontmatter in ${sourcePath}: ${message}`,
		);
	}

	return { frontmatter, content };
}

/**
 * Render a restricted Markdown subset to HTML suitable for trusted, generated
 * static content. Raw HTML is escaped, links use an explicit protocol allowlist,
 * and images must reference local root-relative raster assets.
 */
export function renderSafeMarkdown(
	markdown: string,
	sourcePath: string,
): string {
	const renderer = new marked.Renderer();

	// Raw HTML is displayed as text; Markdown remains the only content format.
	renderer.html = ({ text }) => escapeHtml(text);

	// Marked does not sanitize generated HTML or validate destination URLs.
	renderer.link = function ({ href, title, text, tokens, autolink }) {
		const linkText = autolink
			? escapeHtml(text)
			: this.parser.parseInline(tokens);
		const safeHref = getSafeMarkdownLinkHref(href);
		if (!safeHref) return linkText;

		const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
		return `<a href="${escapeHtml(safeHref)}"${titleAttribute}>${linkText}</a>`;
	};

	renderer.image = ({ href, title, text }) => {
		const safeSrc = getSafeMarkdownImageSrc(href);
		if (!safeSrc) {
			throw new Error(
				`Unsafe Markdown image URL in ${sourcePath}: ${href}. ` +
					"Use a same-origin root-relative raster image asset without query strings or fragments.",
			);
		}

		const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
		return `<img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(text)}"${titleAttribute} loading="lazy" decoding="async">`;
	};

	const html = marked.parse(markdown, {
		async: false,
		gfm: true,
		renderer,
	});

	if (typeof html !== "string") {
		throw new Error(
			`Markdown rendering unexpectedly became asynchronous: ${sourcePath}`,
		);
	}

	return html;
}
