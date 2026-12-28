import { marked } from "marked";
import { parseDocument } from "yaml";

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

function getSafeMarkdownUrl(value: string): URL | undefined {
	const candidate = value.trim();
	if (!candidate || candidate.startsWith("//") || candidate.startsWith("\\")) {
		return undefined;
	}

	try {
		return new URL(candidate, "https://portfolio.invalid");
	} catch {
		return undefined;
	}
}

function isSafeMarkdownLink(value: string): boolean {
	const url = getSafeMarkdownUrl(value);
	return Boolean(
		url &&
		["http:", "https:", "mailto:", "tel:"].includes(url.protocol) &&
		!url.username &&
		!url.password,
	);
}

function isSafeMarkdownImage(value: string): boolean {
	const url = getSafeMarkdownUrl(value);
	return Boolean(
		url &&
		["http:", "https:"].includes(url.protocol) &&
		!url.username &&
		!url.password,
	);
}

/**
 * Render a restricted Markdown subset to HTML suitable for trusted, generated
 * static content. Raw HTML is escaped and link/image protocols are allowlisted.
 */
export function renderSafeMarkdown(
	markdown: string,
	sourcePath: string,
): string {
	const renderer = new marked.Renderer();

	// Raw HTML is displayed as text; Markdown remains the only content format.
	renderer.html = ({ text }) => escapeHtml(text);

	// Marked does not sanitize generated HTML or validate link protocols.
	renderer.link = function ({ href, title, text, tokens, autolink }) {
		const linkText = autolink
			? escapeHtml(text)
			: this.parser.parseInline(tokens);
		if (!isSafeMarkdownLink(href)) return linkText;

		const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
		return `<a href="${escapeHtml(href)}"${titleAttribute}>${linkText}</a>`;
	};

	renderer.image = ({ href, title, text }) => {
		if (!isSafeMarkdownImage(href)) return escapeHtml(text);

		const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
		return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${titleAttribute} loading="lazy" decoding="async">`;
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
