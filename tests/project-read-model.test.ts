import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relativePath: string) =>
	readFileSync(path.join(ROOT, relativePath), "utf8");

describe("Projects summary/detail read-model boundary", () => {
	it("keeps the listing read model free from rendered article HTML", () => {
		const source = read("app/features/projects/data/projects.ts");
		expect(source).toContain('"~/generated/projects"');
		expect(source).not.toContain("generatedProjectBodies");
		expect(source).not.toContain("htmlContent");
	});

	it("loads rendered HTML only through the dedicated detail data module", () => {
		const detailSource = read("app/features/projects/data/project-details.ts");
		expect(detailSource).toContain('"~/generated/project-bodies"');
		expect(detailSource).toContain("getProjectSummaryBySlug");
		expect(detailSource).toContain("htmlContent");
	});

	it("resolves the detail read model through the route loader", () => {
		const detailRoute = read("app/routes/project-detail.tsx");
		expect(detailRoute).toContain("export function loader(");
		expect(detailRoute).toContain(
			"getProjectDetailBySlug(params.lang, params.slug)",
		);
		expect(detailRoute).toContain("loaderData");
		expect(detailRoute).not.toContain(
			"getProjectDetailBySlug(activeLang, slug)",
		);
	});

	it("does not re-export the detail module from the listing feature entry", () => {
		const entrySource = read("app/features/projects/index.ts");
		expect(entrySource).not.toContain("project-details");
		expect(entrySource).not.toContain('from "./detail"');
		expect(read("app/features/projects/detail.ts")).toContain(
			'from "./data/project-details"',
		);
	});

	it("keeps Home and Projects listing routes on summary-only feature API", () => {
		const homeRoute = read("app/routes/home.tsx");
		const listingRoute = read("app/routes/projects.tsx");
		expect(homeRoute).toContain('from "~/features/projects"');
		expect(homeRoute).not.toContain('from "~/features/projects/detail"');
		expect(listingRoute).toContain('from "~/features/projects"');
		expect(listingRoute).not.toContain('from "~/features/projects/detail"');
	});
});
