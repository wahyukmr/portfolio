import { z } from "zod";

import {
	parseMarkdownDocument,
	renderSafeMarkdown,
} from "../../../lib/content/markdown.ts";

const externalUrlSchema = z
	.string()
	.trim()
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

/** Parse shared Markdown/YAML syntax, then enforce the project domain schema. */
export function parseProjectMarkdown(
	raw: string,
	filePath: string,
): ParsedProjectMarkdown {
	const document = parseMarkdownDocument(raw, filePath);
	const parsed = projectFrontmatterSchema.safeParse(document.frontmatter);

	if (!parsed.success) {
		throw new Error(
			`Invalid project metadata in ${filePath}: ${parsed.error.message}`,
		);
	}

	return { data: parsed.data, content: document.content };
}

/** Preserve a domain-named entry point while sharing the safe renderer. */
export function renderProjectMarkdown(
	markdown: string,
	filePath: string,
): string {
	return renderSafeMarkdown(markdown, filePath);
}
