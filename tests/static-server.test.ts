import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { resolveStaticRequest } from "../scripts/lib/static-server.mjs";

const temporaryDirectories: string[] = [];

function createOutputFixture() {
	const root = mkdtempSync(path.join(os.tmpdir(), "portfolio-static-output-"));
	temporaryDirectories.push(root);
	mkdirSync(path.join(root, "en"), { recursive: true });
	writeFileSync(path.join(root, "index.html"), "root", "utf8");
	writeFileSync(path.join(root, "en", "index.html"), "english", "utf8");
	writeFileSync(path.join(root, "404.html"), "not found", "utf8");
	return root;
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		rmSync(directory, { recursive: true, force: true });
	}
});

describe("static build request resolution", () => {
	it("serves the root document and nested directory index", () => {
		const root = createOutputFixture();

		expect(resolveStaticRequest(root, "/")).toMatchObject({
			status: 200,
			filePath: path.join(root, "index.html"),
		});
		expect(
			readFileSync(resolveStaticRequest(root, "/en").filePath!, "utf8"),
		).toBe("english");
	});

	it("returns the static 404 document with an HTTP 404 status", () => {
		const root = createOutputFixture();
		const result = resolveStaticRequest(root, "/missing-route");

		expect(result.status).toBe(404);
		expect(readFileSync(result.filePath!, "utf8")).toBe("not found");
	});

	it.each([
		["encoded parent traversal", "/%2e%2e/secret"],
		["encoded path separator traversal", "/..%2fsecret"],
		["backslash traversal", "/..%5csecret"],
		["literal backslash", "/..\\secret"],
	])("rejects %s", (_description, pathname) => {
		const root = createOutputFixture();
		expect(resolveStaticRequest(root, pathname)).toEqual({ status: 400 });
	});

	it("rejects malformed percent-encoding and decoded null bytes", () => {
		const root = createOutputFixture();
		expect(resolveStaticRequest(root, "/%E0%A4%A")).toEqual({ status: 400 });
		expect(resolveStaticRequest(root, "/%00secret")).toEqual({ status: 400 });
	});

	it("returns a plain 404 result when no custom 404 document exists", () => {
		const root = createOutputFixture();
		rmSync(path.join(root, "404.html"));
		expect(resolveStaticRequest(root, "/missing-route")).toEqual({
			status: 404,
		});
	});

	it.skipIf(process.platform === "win32")(
		"supports a configured output root that is itself a directory symlink",
		() => {
			const root = createOutputFixture();
			const linkedRoot = `${root}-link`;
			try {
				symlinkSync(root, linkedRoot, "dir");
				expect(resolveStaticRequest(linkedRoot, "/")).toMatchObject({
					status: 200,
					filePath: path.join(root, "index.html"),
				});
			} finally {
				rmSync(linkedRoot, { force: true });
			}
		},
	);

	it.skipIf(process.platform === "win32")(
		"rejects symlinks that resolve outside the static output directory",
		() => {
			const root = createOutputFixture();
			const outside = path.join(
				path.dirname(root),
				`${path.basename(root)}-outside.txt`,
			);
			writeFileSync(outside, "outside", "utf8");
			try {
				symlinkSync(outside, path.join(root, "outside.txt"));
				expect(resolveStaticRequest(root, "/outside.txt")).toEqual({
					status: 400,
				});
			} finally {
				rmSync(outside, { force: true });
			}
		},
	);

	it.skipIf(process.platform === "win32")(
		"rejects directory symlinks that resolve outside the static output directory",
		() => {
			const root = createOutputFixture();
			const outside = path.join(
				path.dirname(root),
				`${path.basename(root)}-outside`,
			);
			mkdirSync(outside, { recursive: true });
			writeFileSync(path.join(outside, "index.html"), "outside", "utf8");
			try {
				symlinkSync(outside, path.join(root, "external"), "dir");
				expect(resolveStaticRequest(root, "/external")).toEqual({
					status: 400,
				});
			} finally {
				rmSync(outside, { recursive: true, force: true });
			}
		},
	);
});
