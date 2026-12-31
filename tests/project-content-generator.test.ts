import { EventEmitter } from "node:events";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

import { createServer, type ViteDevServer } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";

import { generateProjectContent } from "../scripts/content/project-content-generator.mjs";
import {
	isRelevantProjectContentEvent,
	projectContentWatcherPlugin,
} from "../scripts/content/project-content-vite-plugin.mjs";

type WatcherPlugin = ReturnType<typeof projectContentWatcherPlugin>;
type ProjectFixture = ReturnType<typeof createTemporaryProject>;

function invokeViteHook<T extends (...args: never[]) => unknown>(
	hook: T | { handler: T } | undefined,
	...args: Parameters<T>
): ReturnType<T> | undefined {
	const fn = typeof hook === "function" ? hook : hook?.handler;
	return fn?.apply({} as never, args) as ReturnType<T> | undefined;
}

const REQUIRED_FRONTMATTER = [
	"summary: A small project summary",
	"status: study-case",
	"role: Independent project",
	"contribution: Implemented the interface",
].join("\n");
const COVER_FRONTMATTER = [
	'cover: "./cover.webp"',
	'coverAlt: "Sample project cover"',
	"coverKind: screenshot",
].join("\n");

const temporaryRoots = new Set<string>();
const activePlugins = new Set<WatcherPlugin>();
const activeViteServers = new Set<ViteDevServer>();

afterEach(async () => {
	for (const viteServer of activeViteServers) await viteServer.close();
	activeViteServers.clear();
	for (const plugin of activePlugins) invokeViteHook(plugin.closeWatcher);
	activePlugins.clear();
	for (const root of temporaryRoots) {
		rmSync(root, { recursive: true, force: true });
	}
	temporaryRoots.clear();
	vi.useRealTimers();
	vi.restoreAllMocks();
});

function createTemporaryProject({ slug = "sample-project" } = {}) {
	const root = mkdtempSync(path.join(os.tmpdir(), "portfolio-content-"));
	temporaryRoots.add(root);
	const contentRoot = path.join(root, "app", "content", "projects");
	const projectRoot = path.join(contentRoot, slug);
	mkdirSync(projectRoot, { recursive: true });

	for (const lang of ["en", "id"]) {
		writeProjectMarkdown(projectRoot, lang, `Sample project ${lang}`);
	}

	return { root, contentRoot, projectRoot };
}

function writeProjectMarkdown(
	projectRoot: string,
	lang: string,
	title: string,
	extra = "",
	body = "## Overview\n\nA useful project.",
) {
	const metadata = [
		`title: ${JSON.stringify(title)}`,
		REQUIRED_FRONTMATTER,
		extra,
	]
		.filter(Boolean)
		.join("\n");

	writeFileSync(
		path.join(projectRoot, `${lang}.md`),
		`---\n${metadata}\n---\n\n${body}\n`,
		"utf8",
	);
}

function readGenerated(root: string) {
	return readFileSync(
		path.join(root, "app", "generated", "projects.ts"),
		"utf8",
	);
}

function readGeneratedBodies(root: string) {
	return readFileSync(
		path.join(root, "app", "generated", "project-bodies.ts"),
		"utf8",
	);
}

function setupWatcher(
	fixture: ProjectFixture,
	{ debounceMs = 180, listening = true } = {},
) {
	const watcher = Object.assign(new EventEmitter(), {
		add: vi.fn(),
	});
	const httpServer = Object.assign(new EventEmitter(), { listening });

	const reloadMessages: unknown[] = [];
	const infoMessages: string[] = [];
	const errorMessages: string[] = [];

	const plugin = projectContentWatcherPlugin({
		root: fixture.root,
		contentRoot: fixture.contentRoot,
		debounceMs,
	});
	activePlugins.add(plugin);

	invokeViteHook(plugin.configureServer, {
		watcher,
		httpServer,
		ws: { send: (message: unknown) => reloadMessages.push(message) },
		config: {
			logger: {
				info: (message: string) => infoMessages.push(message),
				error: (message: string) => errorMessages.push(message),
			},
		},
	} as unknown as ViteDevServer);

	return {
		watcher,
		httpServer,
		plugin,
		reloadMessages,
		infoMessages,
		errorMessages,
	};
}

async function flushDebounce(debounceMs = 180) {
	await vi.advanceTimersByTimeAsync(debounceMs + 1);
}

describe("project content generator", () => {
	it("generates every required locale and renders Markdown before application startup", () => {
		const { root } = createTemporaryProject();
		const result = generateProjectContent({ root });
		const generated = readGenerated(root);
		const generatedBodies = readGeneratedBodies(root);

		expect(result.projectCount).toBe(2);
		expect(result.changed).toBe(true);
		expect(generated).toContain("Sample project en");
		expect(generated).toContain("Sample project id");
		expect(generated).not.toContain("htmlContent");
		expect(generated).not.toContain("<h2>Overview</h2>");
		expect(generatedBodies).toContain("<h2>Overview</h2>");
		expect(generatedBodies).toContain("<p>A useful project.</p>");
		expect(generated).toContain(
			"export const generatedProjects: ProjectSummary[]",
		);
	});

	it("rejects remote Markdown images and preserves the last valid generated output", () => {
		const { root, projectRoot } = createTemporaryProject();
		generateProjectContent({ root });
		const validSummary = readGenerated(root);
		const validBodies = readGeneratedBodies(root);

		writeProjectMarkdown(
			projectRoot,
			"en",
			"Sample project en",
			"",
			"![Remote image](https://images.example.com/remote.webp)",
		);

		expect(() => generateProjectContent({ root })).toThrow(
			/Unsafe Markdown image URL.*same-origin root-relative raster image asset/,
		);
		expect(readGenerated(root)).toBe(validSummary);
		expect(readGeneratedBodies(root)).toBe(validBodies);
	});

	it("keeps long rendered article bodies out of the listing read model", () => {
		const { root } = createTemporaryProject();
		const result = generateProjectContent({ root });

		expect(result.generatedFile).toBe(
			path.join(root, "app", "generated", "projects.ts"),
		);
		expect(result.detailGeneratedFile).toBe(
			path.join(root, "app", "generated", "project-bodies.ts"),
		);
		expect(readGenerated(root)).not.toContain("htmlContent");
		expect(readGeneratedBodies(root)).toContain("htmlContent");
	});

	it("writes cover assets as deduplicated relative Vite URL imports", () => {
		const { root, projectRoot } = createTemporaryProject();
		writeFileSync(path.join(projectRoot, "cover.webp"), "test-image");
		for (const lang of ["en", "id"]) {
			writeProjectMarkdown(
				projectRoot,
				lang,
				`Sample project ${lang}`,
				COVER_FRONTMATTER,
			);
		}

		generateProjectContent({ root });
		const generated = readGenerated(root);
		expect(generated).toMatch(
			/import projectCover0 from "\.\.\/content\/projects\/sample-project\/cover\.webp\?url";/,
		);
		expect(generated.match(/import projectCover0/g)).toHaveLength(1);
		expect(generated).toContain('"coverUrl": projectCover0');
		expect(generated).not.toContain('"cover": "./cover.webp"');
	});

	it("does not rewrite an unchanged generated module", () => {
		const { root } = createTemporaryProject();
		const first = generateProjectContent({ root });
		const second = generateProjectContent({ root });

		expect(first.changed).toBe(true);
		expect(second.changed).toBe(false);
		expect(first.source).toBe(second.source);
		expect(first.detailSource).toBe(second.detailSource);
	});

	it("produces deterministic output with projects sorted by slug and locale", () => {
		const { root, contentRoot } = createTemporaryProject();
		const alpha = path.join(contentRoot, "alpha-project");
		const zeta = path.join(contentRoot, "zeta-project");
		mkdirSync(alpha);
		mkdirSync(zeta);
		for (const lang of ["en", "id"]) {
			writeProjectMarkdown(alpha, lang, `Alpha ${lang}`);
			writeProjectMarkdown(zeta, lang, `Zeta ${lang}`);
		}

		const result = generateProjectContent({ root });
		expect(result.projectCount).toBe(6);
		const alphaIndex = result.source.indexOf('"slug": "alpha-project"');
		const sampleIndex = result.source.indexOf('"slug": "sample-project"');
		const zetaIndex = result.source.indexOf('"slug": "zeta-project"');
		expect(alphaIndex).toBeLessThan(sampleIndex);
		expect(sampleIndex).toBeLessThan(zetaIndex);
	});

	it("supports a nested cover asset inside the project directory", () => {
		const { root, projectRoot } = createTemporaryProject();
		const imageDirectory = path.join(projectRoot, "images");
		mkdirSync(imageDirectory);
		writeFileSync(path.join(imageDirectory, "cover.webp"), "image");
		for (const lang of ["en", "id"]) {
			writeProjectMarkdown(
				projectRoot,
				lang,
				`Nested cover ${lang}`,
				COVER_FRONTMATTER.replace("./cover.webp", "images/cover.webp"),
			);
		}

		const result = generateProjectContent({ root });
		expect(result.source).toContain("sample-project/images/cover.webp?url");
	});

	it("fails when the project content directory does not exist", () => {
		const root = mkdtempSync(
			path.join(os.tmpdir(), "portfolio-content-empty-"),
		);
		temporaryRoots.add(root);
		expect(() => generateProjectContent({ root })).toThrow(
			/Project content directory not found/,
		);
	});

	it.skipIf(process.platform === "win32")(
		"rejects a content root that is a symbolic link",
		() => {
			const { root, contentRoot } = createTemporaryProject();
			const actualContentRoot = path.join(root, "actual-projects");
			rmSync(contentRoot, { recursive: true, force: true });
			mkdirSync(actualContentRoot);
			const linkedContentRoot = path.join(root, "linked-projects");
			symlinkSync(actualContentRoot, linkedContentRoot, "dir");
			expect(() =>
				generateProjectContent({ root, contentRoot: linkedContentRoot }),
			).toThrow(/Project content root must be a real directory/);
		},
	);

	it("fails when the content directory contains no projects", () => {
		const { root, contentRoot } = createTemporaryProject();
		rmSync(path.join(contentRoot, "sample-project"), {
			recursive: true,
			force: true,
		});
		expect(() => generateProjectContent({ root })).toThrow(
			/No project content directories were found/,
		);
	});

	it.each(["UpperCase", "_draft", "project.name", "project name"])(
		"rejects invalid project folder slug: %s",
		(slug) => {
			const { root, contentRoot } = createTemporaryProject();
			const invalidDirectory = path.join(contentRoot, slug);
			mkdirSync(invalidDirectory);
			for (const lang of ["en", "id"])
				writeProjectMarkdown(invalidDirectory, lang, `Invalid ${lang}`);
			expect(() => generateProjectContent({ root })).toThrow(
				/Invalid project directory name/,
			);
		},
	);

	it("fails when a required localized Markdown file is missing", () => {
		const { root, projectRoot } = createTemporaryProject();
		rmSync(path.join(projectRoot, "id.md"));
		expect(() => generateProjectContent({ root })).toThrow(
			/Missing id\.md for project sample-project/,
		);
	});

	it("does not create a generated module when the first generation is invalid", () => {
		const { root, projectRoot } = createTemporaryProject();
		writeProjectMarkdown(
			projectRoot,
			"en",
			"Invalid project",
			"unknownField: true",
		);

		expect(() => generateProjectContent({ root })).toThrow(
			/Invalid project metadata/,
		);
		expect(() => readGenerated(root)).toThrow();
		expect(() => readGeneratedBodies(root)).toThrow();
	});

	it("rejects a directory with a Markdown file extension", () => {
		const { root, projectRoot } = createTemporaryProject();
		mkdirSync(path.join(projectRoot, "fr.md"));

		expect(() => generateProjectContent({ root })).toThrow(
			/Project Markdown entries must be regular files/,
		);
	});

	it("fails when a project folder contains an unsupported locale file", () => {
		const { root, projectRoot } = createTemporaryProject();
		writeProjectMarkdown(projectRoot, "fr", "Sample project fr");
		expect(() => generateProjectContent({ root })).toThrow(
			/Unsupported project language file.*fr\.md/,
		);
	});

	it("preserves the last valid generated output when subsequent validation fails", () => {
		const { root, projectRoot } = createTemporaryProject();
		generateProjectContent({ root });
		const validOutput = readGenerated(root);
		const validBodies = readGeneratedBodies(root);
		writeProjectMarkdown(
			projectRoot,
			"en",
			"Invalid project",
			"unknownField: true",
		);

		expect(() => generateProjectContent({ root })).toThrow(
			/Invalid project metadata/,
		);
		expect(readGenerated(root)).toBe(validOutput);
		expect(readGeneratedBodies(root)).toBe(validBodies);
		expect(
			readdirSync(
				path.dirname(path.join(root, "app/generated/projects.ts")),
			).sort(),
		).toEqual(["project-bodies.ts", "projects.ts"]);
	});

	it.each([
		"../outside.webp",
		"nested/../outside.webp",
		"/tmp/outside.webp",
		"C:/outside.webp",
		"C:\\outside.webp",
		"file:///etc/passwd",
		"https://example.com/cover.webp",
		"nested\\outside.webp",
		"nested//outside.webp",
	])("rejects unsafe cover path: %s", (coverPath) => {
		const { root, projectRoot } = createTemporaryProject();
		const frontmatter = [
			`cover: ${JSON.stringify(coverPath)}`,
			'coverAlt: "Outside image"',
			"coverKind: screenshot",
		].join("\n");
		for (const lang of ["en", "id"])
			writeProjectMarkdown(projectRoot, lang, `Sample ${lang}`, frontmatter);
		expect(() => generateProjectContent({ root })).toThrow(
			/Invalid project cover path/,
		);
	});

	it.each(["cover.svg", "cover.gif", "cover.pdf", "cover.txt"])(
		"rejects unsupported cover extension: %s",
		(coverPath) => {
			const { root, projectRoot } = createTemporaryProject();
			writeFileSync(path.join(projectRoot, coverPath), "asset");
			const frontmatter = [
				`cover: ${JSON.stringify(`./${coverPath}`)}`,
				'coverAlt: "Unsupported image"',
				"coverKind: screenshot",
			].join("\n");
			for (const lang of ["en", "id"])
				writeProjectMarkdown(projectRoot, lang, `Sample ${lang}`, frontmatter);
			expect(() => generateProjectContent({ root })).toThrow(
				/Unsupported project cover extension/,
			);
		},
	);

	it("rejects missing covers and directories masquerading as image files", () => {
		const { root, projectRoot } = createTemporaryProject();
		mkdirSync(path.join(projectRoot, "cover.webp"));
		for (const lang of ["en", "id"])
			writeProjectMarkdown(
				projectRoot,
				lang,
				`Sample ${lang}`,
				COVER_FRONTMATTER,
			);
		expect(() => generateProjectContent({ root })).toThrow(/Cover not found/i);
	});

	it.skipIf(process.platform === "win32")(
		"rejects a cover symlink that resolves outside the project directory",
		() => {
			const { root, projectRoot } = createTemporaryProject();
			const outsideAsset = path.join(root, "outside.webp");
			writeFileSync(outsideAsset, "outside");
			symlinkSync(outsideAsset, path.join(projectRoot, "cover.webp"));
			for (const lang of ["en", "id"]) {
				writeProjectMarkdown(
					projectRoot,
					lang,
					`Sample ${lang}`,
					COVER_FRONTMATTER,
				);
			}
			expect(() => generateProjectContent({ root })).toThrow(
				/Project cover resolves outside its content directory/,
			);
		},
	);

	it.skipIf(process.platform === "win32")(
		"allows a cover symlink that resolves to an asset inside the same project",
		() => {
			const { root, projectRoot } = createTemporaryProject();
			writeFileSync(path.join(projectRoot, "original.webp"), "image");
			symlinkSync(
				path.join(projectRoot, "original.webp"),
				path.join(projectRoot, "cover.webp"),
			);
			for (const lang of ["en", "id"]) {
				writeProjectMarkdown(
					projectRoot,
					lang,
					`Sample ${lang}`,
					COVER_FRONTMATTER,
				);
			}
			const result = generateProjectContent({ root });
			expect(result.source).toContain("sample-project/cover.webp?url");
		},
	);

	it.skipIf(process.platform === "win32")(
		"rejects a project directory symlink instead of silently skipping it",
		() => {
			const { root, contentRoot } = createTemporaryProject();
			const outsideProject = path.join(root, "outside-project");
			mkdirSync(outsideProject);
			for (const lang of ["en", "id"])
				writeProjectMarkdown(outsideProject, lang, `Outside ${lang}`);
			symlinkSync(
				outsideProject,
				path.join(contentRoot, "linked-project"),
				"dir",
			);
			expect(() => generateProjectContent({ root })).toThrow(
				/Project content directories must not be symbolic links/,
			);
		},
	);

	it.skipIf(process.platform === "win32")(
		"rejects an unsupported-locale Markdown symlink",
		() => {
			const { root, projectRoot } = createTemporaryProject();
			const outsideMarkdown = path.join(root, "outside-fr.md");
			writeFileSync(
				outsideMarkdown,
				`---\n${REQUIRED_FRONTMATTER}\n---\n\nOutside`,
			);
			symlinkSync(outsideMarkdown, path.join(projectRoot, "fr.md"));
			expect(() => generateProjectContent({ root })).toThrow(
				/Project Markdown files must not be symbolic links/,
			);
		},
	);

	it.skipIf(process.platform === "win32")(
		"rejects localized Markdown symlinks",
		() => {
			const { root, projectRoot } = createTemporaryProject();
			const outsideMarkdown = path.join(root, "outside.md");
			writeFileSync(
				outsideMarkdown,
				`---\n${REQUIRED_FRONTMATTER}\n---\n\nOutside`,
			);
			rmSync(path.join(projectRoot, "en.md"));
			symlinkSync(outsideMarkdown, path.join(projectRoot, "en.md"));
			expect(() => generateProjectContent({ root })).toThrow(
				/Project Markdown must be a regular file/,
			);
		},
	);

	it("rejects writing the generated module when its parent path is a file", () => {
		const { root } = createTemporaryProject();
		const blocker = path.join(root, "not-a-directory");
		writeFileSync(blocker, "block");
		expect(() =>
			generateProjectContent({
				root,
				generatedFile: path.join(blocker, "projects.ts"),
			}),
		).toThrow();
	});
});

describe("project content watcher with a real Vite server", () => {
	it("observes filesystem changes and regenerates content through Vite's watcher", async () => {
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });

		const viteServer = await createServer({
			configFile: false,
			root: fixture.root,
			appType: "custom",
			logLevel: "silent",
			plugins: [
				projectContentWatcherPlugin({
					root: fixture.root,
					contentRoot: fixture.contentRoot,
					debounceMs: 35,
				}),
			],
			server: {
				host: "127.0.0.1",
				port: 0,
			},
			optimizeDeps: {
				noDiscovery: true,
				include: [],
			},
		});
		activeViteServers.add(viteServer);

		try {
			await viteServer.listen();
			await vi.waitFor(
				() => {
					expect(
						viteServer.watcher.getWatched()[fixture.projectRoot],
					).toContain("en.md");
				},
				{ timeout: 5_000, interval: 25 },
			);

			const reloadSpy = vi.spyOn(viteServer.ws, "send");
			writeProjectMarkdown(
				fixture.projectRoot,
				"en",
				"Updated by the real Vite watcher",
			);

			await vi.waitFor(
				() => {
					expect(readGenerated(fixture.root)).toContain(
						"Updated by the real Vite watcher",
					);
				},
				{ timeout: 5_000, interval: 25 },
			);
			expect(reloadSpy).toHaveBeenCalledWith({ type: "full-reload" });
		} finally {
			await viteServer.close();
			activeViteServers.delete(viteServer);
		}
	});
});

describe("project content watcher event filtering", () => {
	const contentRoot = path.resolve("fixtures/content/projects");

	it.each([
		["add", "demo/en.md", true],
		["change", "demo/EN.MD", true],
		["unlink", "demo/id.md", true],
		["add", "demo/cover.webp", true],
		["change", "demo/cover.PNG", true],
		["unlink", "demo/cover.avif", true],
		["add", "new-project", false],
		["addDir", "new-project", true],
		["unlinkDir", "old-project", true],
		["change", "demo/notes.txt", false],
		["change", "demo/assets/cover.jpeg", true],
		["change", "demo/assets/cover.svg", false],
		["change", "demo/assets/.cache/cover.webp", false],
		["change", "../outside/en.md", false],
		["change", "demo/.en.md.swp", false],
		["addDir", ".draft", false],
		["ready", "demo/en.md", false],
	])("classifies %s %s as relevant=%s", (event, relativePath, expected) => {
		expect(
			isRelevantProjectContentEvent(
				event,
				path.resolve(contentRoot, relativePath),
				contentRoot,
			),
		).toBe(expected);
	});

	it("ignores the content root itself and paths outside it", () => {
		expect(
			isRelevantProjectContentEvent("addDir", contentRoot, contentRoot),
		).toBe(false);
		expect(
			isRelevantProjectContentEvent(
				"change",
				path.resolve("outside-projects/en.md"),
				contentRoot,
			),
		).toBe(false);
	});
});

describe("project content watcher lifecycle and recovery", () => {
	it("registers all relevant watcher events and the content root", () => {
		const fixture = createTemporaryProject();
		const server = setupWatcher(fixture);
		expect(server.watcher.add).toHaveBeenCalledWith(fixture.contentRoot);
		for (const event of ["add", "change", "unlink", "addDir", "unlinkDir"])
			expect(server.watcher.listenerCount(event)).toBe(1);
	});

	it("starts watching the content root when the Vite HTTP server begins listening", () => {
		const fixture = createTemporaryProject();
		const server = setupWatcher(fixture, { listening: false });

		expect(server.watcher.add).not.toHaveBeenCalled();
		server.httpServer.emit("listening");
		expect(server.watcher.add).toHaveBeenCalledWith(fixture.contentRoot);
	});

	it("debounces a burst of Markdown edits into one generation and one reload", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		const server = setupWatcher(fixture, { debounceMs: 50 });
		generateProjectContent({ root: fixture.root });

		writeProjectMarkdown(fixture.projectRoot, "en", "First update");
		server.watcher.emit("change", path.join(fixture.projectRoot, "en.md"));
		writeProjectMarkdown(fixture.projectRoot, "en", "Second update");
		server.watcher.emit("change", path.join(fixture.projectRoot, "en.md"));
		await flushDebounce(50);

		expect(readGenerated(fixture.root)).toContain("Second update");
		expect(readGenerated(fixture.root)).not.toContain("First update");
		expect(server.reloadMessages).toEqual([{ type: "full-reload" }]);
	});

	it("does not reload when regenerated output is unchanged", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		const server = setupWatcher(fixture, { debounceMs: 40 });
		generateProjectContent({ root: fixture.root });
		server.watcher.emit("change", path.join(fixture.projectRoot, "en.md"));
		await flushDebounce(40);
		expect(server.reloadMessages).toHaveLength(0);
	});

	it("reloads for asset-only changes even when generated TypeScript is unchanged", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		writeFileSync(path.join(fixture.projectRoot, "cover.webp"), "image-v1");
		for (const lang of ["en", "id"])
			writeProjectMarkdown(
				fixture.projectRoot,
				lang,
				`Sample ${lang}`,
				COVER_FRONTMATTER,
			);
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });

		writeFileSync(path.join(fixture.projectRoot, "cover.webp"), "image-v2");
		server.watcher.emit("change", path.join(fixture.projectRoot, "cover.webp"));
		await flushDebounce(40);
		expect(server.reloadMessages).toEqual([{ type: "full-reload" }]);
	});

	it("coalesces Markdown and image changes into one reload", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		writeFileSync(path.join(fixture.projectRoot, "cover.webp"), "image-v1");
		for (const lang of ["en", "id"])
			writeProjectMarkdown(
				fixture.projectRoot,
				lang,
				`Sample ${lang}`,
				COVER_FRONTMATTER,
			);
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });
		writeFileSync(path.join(fixture.projectRoot, "cover.webp"), "image-v2");
		server.watcher.emit("change", path.join(fixture.projectRoot, "cover.webp"));
		writeProjectMarkdown(fixture.projectRoot, "en", "Updated content");
		server.watcher.emit("change", path.join(fixture.projectRoot, "en.md"));
		await flushDebounce(40);
		expect(server.reloadMessages).toHaveLength(1);
		expect(readGenerated(fixture.root)).toContain("Updated content");
	});

	it("regenerates when a complete project directory is added", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });
		const newProjectRoot = path.join(fixture.contentRoot, "another-project");
		mkdirSync(newProjectRoot);
		for (const lang of ["en", "id"])
			writeProjectMarkdown(newProjectRoot, lang, `Another project ${lang}`);
		server.watcher.emit("addDir", newProjectRoot);
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toContain("Another project en");
		expect(server.reloadMessages).toHaveLength(1);
	});

	it("recovers when a new project directory is populated after its first watcher event", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const previousOutput = readGenerated(fixture.root);
		const server = setupWatcher(fixture, { debounceMs: 40 });
		const newProjectRoot = path.join(
			fixture.contentRoot,
			"incremental-project",
		);
		mkdirSync(newProjectRoot);

		server.watcher.emit("addDir", newProjectRoot);
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toBe(previousOutput);
		expect(server.errorMessages).toHaveLength(1);

		writeProjectMarkdown(newProjectRoot, "en", "Incremental project en");
		server.watcher.emit("add", path.join(newProjectRoot, "en.md"));
		writeProjectMarkdown(newProjectRoot, "id", "Incremental project id");
		server.watcher.emit("add", path.join(newProjectRoot, "id.md"));
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toContain("Incremental project en");
		expect(readGenerated(fixture.root)).toContain("Incremental project id");
		expect(server.reloadMessages).toHaveLength(1);
	});

	it("removes a deleted project from generated output", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		const secondProject = path.join(fixture.contentRoot, "second-project");
		mkdirSync(secondProject);
		for (const lang of ["en", "id"])
			writeProjectMarkdown(secondProject, lang, `Second ${lang}`);
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });
		rmSync(secondProject, { recursive: true, force: true });
		server.watcher.emit("unlinkDir", secondProject);
		await flushDebounce(40);
		const generated = readGenerated(fixture.root);
		expect(generated).not.toContain("second-project");
		expect(generated).toContain("sample-project");
		expect(server.reloadMessages).toHaveLength(1);
	});

	it("preserves valid output on invalid edits and recovers after content is fixed", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const validOutput = readGenerated(fixture.root);
		const server = setupWatcher(fixture, { debounceMs: 40 });

		writeProjectMarkdown(
			fixture.projectRoot,
			"id",
			"Invalid localized entry",
			"unknownField: true",
		);
		server.watcher.emit("change", path.join(fixture.projectRoot, "id.md"));
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toBe(validOutput);
		expect(server.errorMessages).toHaveLength(1);
		expect(server.errorMessages[0]).toContain(
			"last valid generated module was kept",
		);
		expect(server.reloadMessages).toHaveLength(0);

		writeProjectMarkdown(fixture.projectRoot, "id", "Fixed localized entry");
		server.watcher.emit("change", path.join(fixture.projectRoot, "id.md"));
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toContain("Fixed localized entry");
		expect(server.reloadMessages).toHaveLength(1);
	});

	it("recovers after a required locale file is removed and restored", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const validOutput = readGenerated(fixture.root);
		const server = setupWatcher(fixture, { debounceMs: 40 });
		rmSync(path.join(fixture.projectRoot, "id.md"));
		server.watcher.emit("unlink", path.join(fixture.projectRoot, "id.md"));
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toBe(validOutput);
		expect(server.errorMessages).toHaveLength(1);

		writeProjectMarkdown(fixture.projectRoot, "id", "Restored locale");
		server.watcher.emit("add", path.join(fixture.projectRoot, "id.md"));
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toContain("Restored locale");
		expect(server.reloadMessages).toHaveLength(1);
	});

	it("ignores irrelevant events without scheduling a generation", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });
		server.watcher.emit("change", path.join(fixture.projectRoot, "notes.txt"));
		server.watcher.emit("change", path.resolve("outside/en.md"));
		await flushDebounce(40);
		expect(server.reloadMessages).toHaveLength(0);
		expect(server.errorMessages).toHaveLength(0);
	});

	it("cancels pending work and removes listeners when the plugin is closed", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });
		writeProjectMarkdown(fixture.projectRoot, "en", "Pending update");
		server.watcher.emit("change", path.join(fixture.projectRoot, "en.md"));
		invokeViteHook(server.plugin.closeWatcher);
		invokeViteHook(server.plugin.closeWatcher);
		await flushDebounce(40);
		expect(server.reloadMessages).toHaveLength(0);
		for (const event of ["add", "change", "unlink", "addDir", "unlinkDir"])
			expect(server.watcher.listenerCount(event)).toBe(0);
		expect(server.httpServer.listenerCount("close")).toBe(0);
	});

	it("preserves the last valid output when a referenced cover is deleted, then recovers", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		const coverPath = path.join(fixture.projectRoot, "cover.webp");
		writeFileSync(coverPath, "image-v1");
		for (const lang of ["en", "id"])
			writeProjectMarkdown(
				fixture.projectRoot,
				lang,
				`Sample ${lang}`,
				COVER_FRONTMATTER,
			);
		generateProjectContent({ root: fixture.root });
		const previousOutput = readGenerated(fixture.root);
		const server = setupWatcher(fixture, { debounceMs: 40 });

		rmSync(coverPath);
		server.watcher.emit("unlink", coverPath);
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toBe(previousOutput);
		expect(server.errorMessages).toHaveLength(1);
		expect(server.reloadMessages).toHaveLength(0);

		writeFileSync(coverPath, "image-v2");
		server.watcher.emit("add", coverPath);
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toBe(previousOutput);
		expect(server.reloadMessages).toHaveLength(1);
	});

	it("does not reload after a relevant event when the plugin has been disposed", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });
		invokeViteHook(server.plugin.closeWatcher);
		server.watcher.emit("change", path.join(fixture.projectRoot, "en.md"));
		await flushDebounce(40);
		expect(server.reloadMessages).toHaveLength(0);
		expect(server.errorMessages).toHaveLength(0);
	});

	it("keeps the previous output when the final project directory is removed", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const validOutput = readGenerated(fixture.root);
		const server = setupWatcher(fixture, { debounceMs: 40 });
		rmSync(fixture.projectRoot, { recursive: true, force: true });
		server.watcher.emit("unlinkDir", fixture.projectRoot);
		await flushDebounce(40);
		expect(readGenerated(fixture.root)).toBe(validOutput);
		expect(server.errorMessages).toHaveLength(1);
		expect(server.reloadMessages).toHaveLength(0);
	});

	it("keeps listener cleanup idempotent after the server close event", () => {
		const fixture = createTemporaryProject();
		const server = setupWatcher(fixture);
		expect(server.httpServer.listenerCount("close")).toBe(1);
		server.httpServer.emit("close");
		invokeViteHook(server.plugin.closeWatcher);
		expect(server.httpServer.listenerCount("close")).toBe(0);
		for (const event of ["add", "change", "unlink", "addDir", "unlinkDir"])
			expect(server.watcher.listenerCount(event)).toBe(0);
	});

	it("cleans up watcher listeners when the Vite HTTP server closes", async () => {
		vi.useFakeTimers();
		const fixture = createTemporaryProject();
		generateProjectContent({ root: fixture.root });
		const server = setupWatcher(fixture, { debounceMs: 40 });
		writeProjectMarkdown(fixture.projectRoot, "en", "Pending update");
		server.watcher.emit("change", path.join(fixture.projectRoot, "en.md"));
		server.httpServer.emit("close");
		await flushDebounce(40);
		expect(server.reloadMessages).toHaveLength(0);
		for (const event of ["add", "change", "unlink", "addDir", "unlinkDir"])
			expect(server.watcher.listenerCount(event)).toBe(0);
		expect(server.httpServer.listenerCount("close")).toBe(0);
	});
});
