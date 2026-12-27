import { describe, expect, it } from "vitest";

import {
	decodeXml,
	expectedSocialImagePath,
	parseJsonLd,
	resolveDeploymentOrigin,
} from "../scripts/lib/deployment-validation.mjs";

const invalidDeploymentOrigins: Array<[string, string[]]> = [
	["missing URL", []],
	["invalid URL", ["--url", "not-a-url"]],
	["remote HTTP", ["--url", "http://preview.example.com"]],
	["credentials", ["--url", "https://user:pass@example.com"]],
	["path", ["--url", "https://preview.example.com/path"]],
	[
		"normalized dot-segment path",
		["--url", "https://preview.example.com/path/.."],
	],
	["query", ["--url", "https://preview.example.com/?preview=1"]],
	["empty query delimiter", ["--url", "https://preview.example.com?"]],
	["fragment", ["--url", "https://preview.example.com/#deploy"]],
	["empty fragment delimiter", ["--url", "https://preview.example.com#"]],
];

describe("deployment validation helpers", () => {
	it("accepts bare HTTPS origins with or without a trailing slash", () => {
		expect(
			resolveDeploymentOrigin(["--url", "https://preview.example.com"]),
		).toBe("https://preview.example.com");
		expect(
			resolveDeploymentOrigin(["--url", "https://preview.example.com/"]),
		).toBe("https://preview.example.com");
	});

	it("normalizes deployment host casing", () => {
		expect(
			resolveDeploymentOrigin(["--url", "https://Deploy-Preview.Example.com"]),
		).toBe("https://deploy-preview.example.com");
	});

	it.each([
		"http://localhost:8888",
		"http://127.0.0.1:4173",
		"http://[::1]:4173",
	])("accepts loopback HTTP origins: %s", (url) => {
		expect(resolveDeploymentOrigin(["--url", url])).toBe(url);
	});

	it.each(invalidDeploymentOrigins)("rejects %s", (_description, args) => {
		expect(() => resolveDeploymentOrigin(args)).toThrow();
	});

	it("decodes the five predefined XML entities exactly once", () => {
		expect(decodeXml("&amp;&lt;&gt;&quot;&apos;&amp;lt;")).toBe(`&<>"'&lt;`);
	});

	it("selects the project-specific social preview asset", () => {
		expect(expectedSocialImagePath("/en/projects/cooknify")).toBe(
			"/social/cooknify-case-study-v1.jpg",
		);
		expect(
			expectedSocialImagePath("/id/projects/ecommerce-analytics-dashboard"),
		).toBe("/social/ecommerce-analytics-dashboard-case-study-v1.jpg");
		expect(expectedSocialImagePath("/en/about")).toBe(
			"/social/rose-signal-v1.png",
		);
	});

	it("parses one JSON-LD block regardless of attribute order or quote style", () => {
		expect(
			parseJsonLd(
				`<script data-source='page' type='application/ld+json'>{"@context":"https://schema.org"}</script>`,
			),
		).toEqual({ "@context": "https://schema.org" });
	});

	it("rejects absent, duplicate, and malformed JSON-LD blocks", () => {
		expect(parseJsonLd("<main>No structured data</main>")).toBeUndefined();
		expect(
			parseJsonLd(
				'<script type="application/ld+json">{}</script><script type="application/ld+json">{}</script>',
			),
		).toBeUndefined();
		expect(
			parseJsonLd('<script type="application/ld+json">{invalid}</script>'),
		).toBeUndefined();
	});
});
