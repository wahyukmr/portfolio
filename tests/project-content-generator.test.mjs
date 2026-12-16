import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import {
	mkdtempSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { generateProjectContent } from "../scripts/content/project-content-generator.mjs";
import {
	isRelevantProjectContentEvent,
	projectContentWatcherPlugin,
} from "../scripts/content/project-content-vite-plugin.mjs";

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

function createTemporaryProject() {
	const root = mkdtempSync(path.join(os.tmpdir(), "portfolio-content-"));
	const contentRoot = path.join(root, "app", "content", "projects");
	const projectRoot = path.join(contentRoot, "sample-project");
	mkdirSync(projectRoot, { recursive: true });

	for (const lang of ["en", "id"]) {
		writeProjectMarkdown(projectRoot, lang, `Sample project ${lang}`);
	}

	return { root, contentRoot, projectRoot };
}

function writeProjectMarkdown(
	projectRoot,
	lang,
	title,
	extra = "",
	body = "## Overview\n\nA useful project.",
) {
	const metadata = [`title: "${title}"`, REQUIRED_FRONTMATTER, extra]
		.filter(Boolean)
		.join("\n");

	writeFileSync(
		path.join(projectRoot, `${lang}.md`),
		`---\n${metadata}\n---\n\n${body}\n`,
		"utf8",
	);
}

function readGenerated(root) {
	return readFileSync(
		path.join(root, "app", "generated", "projects.ts"),
		"utf8",
	);
}

function wait(milliseconds) {
	return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function waitFor(assertion, timeoutMs = 1_000) {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		if (assertion()) return;
		await wait(10);
	}
	assert.ok(assertion(), "Timed out waiting for the expected watcher result.");
}

function withTemporaryProject(callback) {
	const fixture = createTemporaryProject();
	try {
		return callback(fixture);
	} finally {
		rmSync(fixture.root, { recursive: true, force: true });
	}
}

test(
	"generates one entry per required language and renders Markdown before " +
		"application startup",
	() =>
		withTemporaryProject(({ root }) => {
			const result = generateProjectContent({ root });
			const generated = readGenerated(root);

			assert.equal(result.projectCount, 2);
			assert.equal(result.changed, true);
			assert.match(generated, /Sample project en/);
			assert.match(generated, /Sample project id/);
			assert.match(generated, /<h2>Overview<\/h2>/);
			assert.match(generated, /<p>A useful project\.<\/p>/);
			assert.match(
				generated,
				/export const generatedProjects: ProjectItem\[\]/,
			);
		}),
);

test("writes cover assets as deduplicated relative Vite URL imports", () =>
	withTemporaryProject(({ root, projectRoot }) => {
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

		assert.match(
			generated,
			/import projectCover0 from "\.\.\/content\/projects\/sample-project\/cover\.webp\?url";/,
		);
		assert.equal((generated.match(/import projectCover0/g) ?? []).length, 1);
		assert.match(generated, /"coverUrl": projectCover0/);
	}));

test("does not rewrite an unchanged generated module", () =>
	withTemporaryProject(({ root }) => {
		const first = generateProjectContent({ root });
		const second = generateProjectContent({ root });

		assert.equal(first.changed, true);
		assert.equal(second.changed, false);
		assert.equal(first.source, second.source);
	}));

test("fails when a required localized Markdown file is missing", () =>
	withTemporaryProject(({ root, projectRoot }) => {
		rmSync(path.join(projectRoot, "id.md"));
		assert.throws(
			() => generateProjectContent({ root }),
			/Missing id\.md for project sample-project/,
		);
	}));

test("fails when a project folder contains an unsupported locale file", () =>
	withTemporaryProject(({ root, projectRoot }) => {
		writeProjectMarkdown(projectRoot, "fr", "Sample project fr");
		assert.throws(
			() => generateProjectContent({ root }),
			/Unsupported project language file.*fr\.md/,
		);
	}));

test("does not replace the last valid output when a subsequent generation fails", () =>
	withTemporaryProject(({ root, projectRoot }) => {
		generateProjectContent({ root });
		const validOutput = readGenerated(root);
		writeProjectMarkdown(
			projectRoot,
			"en",
			"Invalid project",
			"unknownField: true",
		);

		assert.throws(
			() => generateProjectContent({ root }),
			/Invalid project metadata/,
		);
		assert.equal(readGenerated(root), validOutput);
	}));

test("rejects cover paths that escape the project folder", () =>
	withTemporaryProject(({ root, projectRoot }) => {
		for (const lang of ["en", "id"]) {
			writeProjectMarkdown(
				projectRoot,
				lang,
				`Sample project ${lang}`,
				[
					'cover: "../outside.webp"',
					'coverAlt: "Outside image"',
					"coverKind: screenshot",
				].join("\n"),
			);
		}

		assert.throws(
			() => generateProjectContent({ root }),
			/Invalid project cover path/,
		);
	}));

test("rejects missing cover assets", () =>
	withTemporaryProject(({ root, projectRoot }) => {
		for (const lang of ["en", "id"]) {
			writeProjectMarkdown(
				projectRoot,
				lang,
				`Sample project ${lang}`,
				COVER_FRONTMATTER,
			);
		}

		assert.throws(
			() => generateProjectContent({ root }),
			/Cover not found|cover not found/i,
		);
	}));

test("only watches supported content files inside the project content root", () => {
	const contentRoot = path.resolve("fixtures/content/projects");

	assert.equal(
		isRelevantProjectContentEvent(
			"change",
			path.join(contentRoot, "demo/en.md"),
			contentRoot,
		),
		true,
	);
	assert.equal(
		isRelevantProjectContentEvent(
			"add",
			path.join(contentRoot, "demo/cover.webp"),
			contentRoot,
		),
		true,
	);
	assert.equal(
		isRelevantProjectContentEvent(
			"change",
			path.join(contentRoot, "demo/notes.txt"),
			contentRoot,
		),
		false,
	);
	assert.equal(
		isRelevantProjectContentEvent(
			"change",
			path.resolve("outside/en.md"),
			contentRoot,
		),
		false,
	);
	assert.equal(
		isRelevantProjectContentEvent(
			"change",
			path.join(contentRoot, "demo/.en.md.swp"),
			contentRoot,
		),
		false,
	);
	assert.equal(
		isRelevantProjectContentEvent(
			"addDir",
			path.join(contentRoot, ".draft"),
			contentRoot,
		),
		false,
	);
	assert.equal(
		isRelevantProjectContentEvent(
			"addDir",
			path.join(contentRoot, "new-project"),
			contentRoot,
		),
		true,
	);
});

test("Vite watcher regenerates content when a complete project folder is added", async () => {
	const { root, contentRoot } = createTemporaryProject();
	const watcher = new EventEmitter();
	watcher.add = () => {};
	const reloadMessages = [];
	const plugin = projectContentWatcherPlugin({
		root,
		contentRoot,
		debounceMs: 20,
	});

	try {
		generateProjectContent({ root });
		const newProjectRoot = path.join(contentRoot, "another-project");
		mkdirSync(newProjectRoot, { recursive: true });
		for (const lang of ["en", "id"]) {
			writeProjectMarkdown(newProjectRoot, lang, `Another project ${lang}`);
		}

		plugin.configureServer({
			watcher,
			httpServer: new EventEmitter(),
			ws: { send: (message) => reloadMessages.push(message) },
			config: { logger: { info() {}, error() {} } },
		});

		watcher.emit("addDir", newProjectRoot);
		await waitFor(() => reloadMessages.length === 1);

		assert.match(readGenerated(root), /Another project en/);
		assert.match(readGenerated(root), /Another project id/);
		assert.deepEqual(reloadMessages, [{ type: "full-reload" }]);
	} finally {
		plugin.closeWatcher();
		assert.equal(watcher.listenerCount("addDir"), 0);
		rmSync(root, { recursive: true, force: true });
	}
});

test("Vite watcher debounces Markdown edits and reloads successful generations", async () => {
	const { root, contentRoot, projectRoot } = createTemporaryProject();
	const watcher = new EventEmitter();
	watcher.add = () => {};
	const httpServer = new EventEmitter();
	const reloadMessages = [];
	const loggedErrors = [];
	const plugin = projectContentWatcherPlugin({
		root,
		contentRoot,
		debounceMs: 20,
	});

	try {
		generateProjectContent({ root });
		const fakeServer = {
			watcher,
			httpServer,
			ws: { send: (message) => reloadMessages.push(message) },
			config: {
				logger: {
					info() {},
					error(message) {
						loggedErrors.push(message);
					},
				},
			},
		};
		plugin.configureServer(fakeServer);

		writeProjectMarkdown(projectRoot, "en", "Updated title one");
		watcher.emit("change", path.join(projectRoot, "en.md"));
		writeProjectMarkdown(projectRoot, "en", "Updated title two");
		watcher.emit("change", path.join(projectRoot, "en.md"));
		await waitFor(() => reloadMessages.length === 1);

		assert.match(readGenerated(root), /Updated title two/);
		assert.equal(reloadMessages.length, 1);
		assert.deepEqual(reloadMessages[0], { type: "full-reload" });

		const validOutput = readGenerated(root);
		writeProjectMarkdown(
			projectRoot,
			"id",
			"Invalid localized entry",
			"unknownField: true",
		);
		watcher.emit("change", path.join(projectRoot, "id.md"));
		await waitFor(() => loggedErrors.length === 1);

		assert.equal(readGenerated(root), validOutput);
		assert.equal(reloadMessages.length, 1);
		assert.equal(loggedErrors.length, 1);
		assert.match(loggedErrors[0], /last valid generated module was kept/);
	} finally {
		plugin.closeWatcher();
		assert.equal(watcher.listenerCount("change"), 0);
		rmSync(root, { recursive: true, force: true });
	}
});

test("Vite watcher retains asset changes when Markdown events are coalesced", async () => {
	const { root, contentRoot, projectRoot } = createTemporaryProject();
	const watcher = new EventEmitter();
	watcher.add = () => {};
	const reloadMessages = [];
	const plugin = projectContentWatcherPlugin({
		root,
		contentRoot,
		debounceMs: 20,
	});

	try {
		writeFileSync(path.join(projectRoot, "cover.webp"), "image-v1");
		for (const lang of ["en", "id"]) {
			writeProjectMarkdown(
				projectRoot,
				lang,
				`Sample project ${lang}`,
				COVER_FRONTMATTER,
			);
		}
		generateProjectContent({ root });

		plugin.configureServer({
			watcher,
			httpServer: new EventEmitter(),
			ws: { send: (message) => reloadMessages.push(message) },
			config: { logger: { info() {}, error() {} } },
		});

		writeFileSync(path.join(projectRoot, "cover.webp"), "image-v2");
		watcher.emit("change", path.join(projectRoot, "cover.webp"));
		writeProjectMarkdown(projectRoot, "en", "Sample project en");
		watcher.emit("change", path.join(projectRoot, "en.md"));
		await waitFor(() => reloadMessages.length === 1);

		assert.equal(reloadMessages.length, 1);
		assert.deepEqual(reloadMessages[0], { type: "full-reload" });
	} finally {
		plugin.closeWatcher();
		assert.equal(watcher.listenerCount("change"), 0);
		rmSync(root, { recursive: true, force: true });
	}
});
