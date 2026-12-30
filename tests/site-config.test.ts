import { describe, expect, it } from "vitest";

import {
	normalizeSiteUrl,
	PRODUCTION_SITE_URL,
	resolveSiteUrl,
} from "../app/lib/site-config";

describe("canonical site origin configuration", () => {
	it("normalizes an HTTPS origin and removes a trailing slash", () => {
		expect(normalizeSiteUrl(" https://portfolio.example/ ")).toBe(
			"https://portfolio.example",
		);
	});

	it("allows HTTP only for local development origins", () => {
		expect(normalizeSiteUrl("http://localhost:4173/")).toBe(
			"http://localhost:4173",
		);
		expect(normalizeSiteUrl("http://127.0.0.1:3000")).toBe(
			"http://127.0.0.1:3000",
		);
		expect(() => normalizeSiteUrl("http://portfolio.example")).toThrow(/HTTPS/);
	});

	it.each([
		"https://user:secret@portfolio.example",
		"https://portfolio.example/path",
		"https://portfolio.example?preview=1",
		"https://portfolio.example#section",
	])("rejects a non-origin canonical URL: %s", (value) => {
		expect(() => normalizeSiteUrl(value)).toThrow();
	});

	it("uses the confirmed production origin when local configuration is absent", () => {
		expect(
			resolveSiteUrl({
				isNetlifyBuild: false,
			}),
		).toBe(PRODUCTION_SITE_URL);
	});

	it("allows an explicit local origin for preview builds", () => {
		expect(
			resolveSiteUrl({
				isNetlifyBuild: false,
				localUrl: "https://preview.example/",
			}),
		).toBe("https://preview.example");
	});

	it("requires Netlify's primary URL to match the configured production origin", () => {
		expect(
			resolveSiteUrl({
				isNetlifyBuild: true,
				netlifyUrl: PRODUCTION_SITE_URL,
			}),
		).toBe(PRODUCTION_SITE_URL);
		expect(() =>
			resolveSiteUrl({
				isNetlifyBuild: true,
				netlifyUrl: "https://deploy-preview-123.netlify.app",
			}),
		).toThrow(/primary URL mismatch/);
	});
});
