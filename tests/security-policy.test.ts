import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
	buildContentSecurityPolicy,
	collectInlineScriptHashes,
	collectInlineStyleHashes,
	createNetlifyHeadersFile,
	getNetlifyPathsForHtml,
	parseContentSecurityPolicy,
	parseNetlifyHeadersFile,
	STRICT_TRANSPORT_SECURITY_VALUE,
	validateContentSecurityPolicy,
	validateStrictTransportSecurity,
} from "../scripts/lib/security-policy.mjs";

function sha256Source(content: string) {
	return `'sha256-${createHash("sha256").update(content, "utf8").digest("base64")}'`;
}

describe("CSP inline source collection", () => {
	it("hashes exact executable inline script bytes and deduplicates them", () => {
		const html = [
			"<script>window.theme = 'dark';</script>",
			"<script>window.theme = 'dark';</script>",
			'<script type="module">import "/assets/entry.js";</script>',
			'<script src="/assets/external.js"></script>',
			'<script type="application/ld+json">{"name":"Portfolio"}</script>',
			'<script type="application/json">{"private":false}</script>',
		].join("");

		expect(collectInlineScriptHashes(html)).toEqual(
			[
				sha256Source('import "/assets/entry.js";'),
				sha256Source("window.theme = 'dark';"),
			].sort(),
		);
	});

	it("hashes inline style elements separately from style attributes", () => {
		const html = [
			"<style>body { color: red; }</style>",
			'<div style="color: blue">text</div>',
		].join("");

		expect(collectInlineStyleHashes(html)).toEqual([
			sha256Source("body { color: red; }"),
		]);
	});
});

describe("CSP policy construction and validation", () => {
	const scriptHashes = [sha256Source("window.ready = true;")];
	const styleHashes = [sha256Source("body { color: red; }")];

	it("creates a strict script policy with narrowly scoped inline-style support", () => {
		const policy = buildContentSecurityPolicy({ scriptHashes, styleHashes });
		const directives = parseContentSecurityPolicy(policy);

		expect(directives.get("default-src")).toEqual(["'self'"]);
		expect(directives.get("script-src")).toEqual([
			"'self'",
			"'wasm-unsafe-eval'",
			...scriptHashes,
		]);
		expect(directives.get("script-src-attr")).toEqual(["'none'"]);
		expect(directives.get("font-src")).toEqual(["'self'", "data:"]);
		expect(directives.get("style-src-attr")).toEqual(["'unsafe-inline'"]);
		expect(directives.get("style-src-elem")).toEqual([
			"'self'",
			...styleHashes,
		]);
		expect(directives.get("frame-ancestors")).toEqual(["'none'"]);
		expect(policy).not.toContain("'unsafe-eval'");
	});

	it("accepts a policy when its hashes match the generated HTML", () => {
		const policy = buildContentSecurityPolicy({ scriptHashes, styleHashes });
		expect(
			validateContentSecurityPolicy(policy, {
				expectedScriptHashes: scriptHashes,
				expectedStyleHashes: styleHashes,
			}),
		).toMatchObject({ valid: true, errors: [] });
	});

	it("accepts a page that has no inline executable scripts", () => {
		const policy = buildContentSecurityPolicy();
		expect(
			validateContentSecurityPolicy(policy, {
				expectedScriptHashes: [],
				expectedStyleHashes: [],
			}),
		).toMatchObject({ valid: true, errors: [] });
		expect(parseContentSecurityPolicy(policy).get("script-src")).toEqual([
			"'self'",
			"'wasm-unsafe-eval'",
		]);
	});

	it("allows WebAssembly compilation without allowing general JavaScript eval", () => {
		const policy = buildContentSecurityPolicy({ scriptHashes, styleHashes });
		const scriptSources =
			parseContentSecurityPolicy(policy).get("script-src") ?? [];

		expect(scriptSources).toContain("'wasm-unsafe-eval'");
		expect(policy).not.toContain("'unsafe-eval'");
		expect(validateContentSecurityPolicy(policy).valid).toBe(true);

		const missingWasmPermission = policy.replace(" 'wasm-unsafe-eval'", "");
		expect(
			validateContentSecurityPolicy(missingWasmPermission).errors.join(" "),
		).toMatch(/wasm-unsafe-eval/);

		const misplacedWasmPermission = policy.replace(
			"style-src 'self'",
			"style-src 'self' 'wasm-unsafe-eval'",
		);
		const misplacedResult = validateContentSecurityPolicy(
			misplacedWasmPermission,
		);
		expect(misplacedResult.valid).toBe(false);
		expect(misplacedResult.errors.join(" ")).toMatch(
			/only permitted in script-src/,
		);
	});

	it.each([
		[
			"unsafe inline scripts",
			`script-src 'self' ${scriptHashes.join(" ")} 'unsafe-inline'`,
			/unsafe-inline/,
		],
		[
			"unsafe eval",
			`script-src 'self' ${scriptHashes.join(" ")} 'unsafe-eval'`,
			/unsafe-eval/,
		],
		[
			"a wildcard script source",
			`script-src * ${scriptHashes.join(" ")}`,
			/wildcard/,
		],
	])("rejects %s", (_description, scriptDirective, expectedError) => {
		const policy = buildContentSecurityPolicy({ scriptHashes, styleHashes });
		const weakenedPolicy = policy.replace(/script-src [^;]+/, scriptDirective);
		const result = validateContentSecurityPolicy(weakenedPolicy);
		expect(result.valid).toBe(false);
		expect(result.errors.join(" ")).toMatch(expectedError);
	});

	it("rejects broad style-element sources", () => {
		const policy = buildContentSecurityPolicy({ scriptHashes, styleHashes });
		const weakenedPolicy = policy.replace(
			/style-src-elem [^;]+/,
			"style-src-elem 'self' 'unsafe-inline'",
		);
		const result = validateContentSecurityPolicy(weakenedPolicy);
		expect(result.valid).toBe(false);
		expect(result.errors.join(" ")).toMatch(/style-src-elem/);
	});

	it("validates the one-year host-only HSTS policy and rejects broader directives", () => {
		expect(
			validateStrictTransportSecurity(STRICT_TRANSPORT_SECURITY_VALUE),
		).toEqual({ valid: true, errors: [] });
		expect(validateStrictTransportSecurity("MAX-AGE=31536000")).toEqual({
			valid: true,
			errors: [],
		});
		expect(
			validateStrictTransportSecurity("max-age=31536000; includeSubDomains"),
		).toMatchObject({ valid: false });
		expect(validateStrictTransportSecurity("max-age=63072000")).toMatchObject({
			valid: false,
		});
		expect(validateStrictTransportSecurity("max-age=0")).toMatchObject({
			valid: false,
		});
		expect(validateStrictTransportSecurity(undefined)).toMatchObject({
			valid: false,
		});
	});

	it("rejects duplicate and malformed directive names", () => {
		expect(() =>
			parseContentSecurityPolicy("default-src 'self'; default-src *"),
		).toThrow(/Duplicate CSP directive/);
		expect(() => parseContentSecurityPolicy("not_valid source")).toThrow(
			/Invalid CSP directive name/,
		);
	});
});

describe("generated Netlify headers", () => {
	const homePolicy = buildContentSecurityPolicy({
		scriptHashes: [sha256Source("window.home = true;")],
	});
	const localizedPolicy = buildContentSecurityPolicy({
		scriptHashes: [sha256Source("window.localized = true;")],
	});
	const notFoundPolicy = buildContentSecurityPolicy({
		scriptHashes: [sha256Source("window.notFound = true;")],
	});

	it("maps HTML build paths to their public route aliases", () => {
		expect(getNetlifyPathsForHtml("index.html")).toEqual(["/", "/index.html"]);
		expect(getNetlifyPathsForHtml("en/index.html")).toEqual([
			"/en",
			"/en/",
			"/en/index.html",
		]);
		expect(getNetlifyPathsForHtml("en\\index.html")).toEqual([
			"/en",
			"/en/",
			"/en/index.html",
		]);
		expect(getNetlifyPathsForHtml("en/projects/cooknify/index.html")).toEqual([
			"/en/projects/cooknify",
			"/en/projects/cooknify/",
			"/en/projects/cooknify/index.html",
		]);
		expect(getNetlifyPathsForHtml("404.html")).toEqual(["/404.html"]);
	});

	it("rejects unsafe or ambiguous HTML build paths", () => {
		for (const invalidPath of [
			"../outside.html",
			"/absolute/index.html",
			"en//index.html",
			"en/./index.html",
			"en/../index.html",
		]) {
			expect(() => getNetlifyPathsForHtml(invalidPath)).toThrow();
		}
	});

	it("emits route-specific policies and a 404-backed catch-all last", () => {
		const source = createNetlifyHeadersFile({
			documentPolicies: [
				{ path: "/", contentSecurityPolicy: homePolicy },
				{ path: "/index.html", contentSecurityPolicy: homePolicy },
				{ path: "/en", contentSecurityPolicy: localizedPolicy },
				{ path: "/en/", contentSecurityPolicy: localizedPolicy },
				{ path: "/en/index.html", contentSecurityPolicy: localizedPolicy },
				{ path: "/404.html", contentSecurityPolicy: notFoundPolicy },
			],
			fallbackPolicy: notFoundPolicy,
		});
		const parsed = parseNetlifyHeadersFile(source);
		const baselineHeaders = {
			"x-content-type-options": "nosniff",
			"referrer-policy": "strict-origin-when-cross-origin",
			"x-frame-options": "DENY",
			"permissions-policy": "camera=(), microphone=(), geolocation=()",
			"strict-transport-security": STRICT_TRANSPORT_SECURITY_VALUE,
		};

		expect(parsed.get("/")).toMatchObject({
			...baselineHeaders,
			"content-security-policy": homePolicy,
		});
		expect(parsed.get("/en")).toMatchObject({
			...baselineHeaders,
			"content-security-policy": localizedPolicy,
		});
		expect(parsed.get("/en/")?.["content-security-policy"]).toBe(
			localizedPolicy,
		);
		expect(parsed.get("/404.html")).toMatchObject({
			...baselineHeaders,
			"content-security-policy": notFoundPolicy,
			"cache-control": "no-cache",
			"x-robots-tag": "noindex, nofollow",
		});
		expect(parsed.get("/*")).toMatchObject({
			...baselineHeaders,
			"content-security-policy": notFoundPolicy,
		});
		expect([...parsed.keys()].at(-1)).toBe("/*");
		expect(parsed.get("/")?.["content-security-policy"]).not.toBe(
			parsed.get("/*")?.["content-security-policy"],
		);
	});

	it("rejects duplicate route paths and a fallback policy different from 404", () => {
		expect(() =>
			createNetlifyHeadersFile({
				documentPolicies: [
					{ path: "/404.html", contentSecurityPolicy: notFoundPolicy },
					{ path: "/404.html", contentSecurityPolicy: notFoundPolicy },
				],
				fallbackPolicy: notFoundPolicy,
			}),
		).toThrow(/Duplicate document header path/);

		expect(() =>
			createNetlifyHeadersFile({
				documentPolicies: [
					{ path: "/404.html", contentSecurityPolicy: notFoundPolicy },
				],
				fallbackPolicy: homePolicy,
			}),
		).toThrow(/fallback CSP must match/);
	});

	it("rejects header values without a route and duplicate header names", () => {
		expect(() =>
			parseNetlifyHeadersFile(
				"  Content-Security-Policy: default-src 'self'\n",
			),
		).toThrow(/no preceding path/);
		expect(() =>
			parseNetlifyHeadersFile("/*\n  X-Test: one\n  x-test: two\n"),
		).toThrow(/Duplicate x-test/);
	});
});
