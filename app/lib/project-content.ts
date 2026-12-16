import { marked } from "marked";
import { parseDocument } from "yaml";
import { z } from "zod";

const externalUrlSchema = z
	.string()
	.trim()
	.url()
	.refine(
		(value) => {
			try {
				const parsed = new URL(value);
				return (
					["http:", "https:"].includes(parsed.protocol) &&
					!parsed.username &&
					!parsed.password
				);
			} catch {
				return false;
			}
		},
		{ message: "URL must use HTTP or HTTPS without embedded credentials." },
	);

const projectFrontmatterSchema = z
	.object({
		title: z.string().trim().min(1),
		summary: z.string().trim().min(1),
		featured: z.boolean().default(false),
		status: z.enum(["study-case", "in-progress", "completed"]),
		role: z.string().trim().min(1),
		contribution: z.string().trim().min(1),
		cover: z.string().trim().min(1).optional(),
		coverAlt: z.string().trim().min(1).optional(),
		coverKind: z.enum(["screenshot", "illustration", "diagram"]).optional(),
		tags: z.array(z.string().trim().min(1)).default([]),
		demoUrl: externalUrlSchema.optional(),
		repoUrl: externalUrlSchema.optional(),
	})
	.strict()
	.superRefine((metadata, context) => {
		if (metadata.cover && !metadata.coverAlt) {
			context.addIssue({
				code: "custom",
				path: ["coverAlt"],
				message: "A descriptive coverAlt is required when cover is provided.",
			});
		}

		if (metadata.cover && !metadata.coverKind) {
			context.addIssue({
				code: "custom",
				path: ["coverKind"],
				message: "A coverKind is required when cover is provided.",
			});
		}

		if (!metadata.cover && (metadata.coverAlt || metadata.coverKind)) {
			context.addIssue({
				code: "custom",
				path: ["cover"],
				message: "coverAlt and coverKind require a cover image.",
			});
		}
	});

export type ProjectFrontmatter = z.infer<typeof projectFrontmatterSchema>;

export interface ParsedProjectMarkdown {
	data: ProjectFrontmatter;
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

function extractFrontmatter(raw: string, filePath: string) {
	const source = raw.replace(/^\uFEFF/, "");
	const match = source.match(
		/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n\r?\n|\r?\n|$)([\s\S]*)$/,
	);

	if (!match) {
		throw new Error(
			`Missing or malformed YAML frontmatter in project content: ${filePath}`,
		);
	}

	return { yaml: match[1], content: match[2] };
}

export function parseProjectMarkdown(
	raw: string,
	filePath: string,
): ParsedProjectMarkdown {
	const { yaml, content } = extractFrontmatter(raw, filePath);
	const document = parseDocument(yaml, {
		prettyErrors: true,
		uniqueKeys: true,
	});

	if (document.errors.length > 0) {
		const messages = document.errors.map((error) => error.message).join("; ");
		throw new Error(`Invalid YAML frontmatter in ${filePath}: ${messages}`);
	}

	let metadata: unknown;
	try {
		metadata = document.toJS();
	} catch (error) {
		const message =
			error instanceof Error ? error.message : "Unknown YAML error";
		throw new Error(
			`Unable to read YAML frontmatter in ${filePath}: ${message}`,
		);
	}

	const parsed = projectFrontmatterSchema.safeParse(metadata);
	if (!parsed.success) {
		throw new Error(
			`Invalid project metadata in ${filePath}: ${parsed.error.message}`,
		);
	}

	return { data: parsed.data, content };
}

export function renderProjectMarkdown(
	markdown: string,
	filePath: string,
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
			`Markdown rendering unexpectedly became asynchronous: ${filePath}`,
		);
	}

	return html;
}
