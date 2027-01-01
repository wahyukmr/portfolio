import { expect, test } from "@playwright/test";

import { localisedRoutes, playwrightBaseURL } from "./support/routes";

type CspViolation = {
	directive: string;
	blockedURI: string;
	violatedDirective: string;
};

test.describe("production-equivalent security headers", () => {
	test("serves a restrictive CSP and baseline security headers", async ({
		request,
	}) => {
		const response = await request.head("/en");
		expect(response.status()).toBe(200);
		const headers = response.headers();

		expect(headers["x-content-type-options"]).toBe("nosniff");
		expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
		expect(headers["x-frame-options"]).toBe("DENY");
		expect(headers["permissions-policy"]).toBe(
			"camera=(), microphone=(), geolocation=()",
		);
		expect(headers["strict-transport-security"]).toBe("max-age=31536000");

		const csp = headers["content-security-policy"] ?? "";
		expect(csp).toContain("default-src 'self'");
		expect(csp).toContain("base-uri 'self'");
		expect(csp).toContain("object-src 'none'");
		expect(csp).toContain("frame-ancestors 'none'");
		expect(csp).toContain("script-src 'self'");
		expect(csp).toMatch(/script-src 'self' 'wasm-unsafe-eval'(?:\s|;)/);
		expect(csp).toContain("script-src-attr 'none'");
		expect(csp).toContain("style-src-attr 'unsafe-inline'");
		expect(csp).not.toContain("'unsafe-eval'");
		expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
		expect(csp).not.toMatch(/script-src[^;]*\*/);
	});

	test("applies HSTS to static metadata and font responses", async ({
		request,
	}) => {
		for (const route of [
			"/robots.txt",
			"/sitemap.xml",
			"/fonts/GeneralSans-Regular.woff2",
		]) {
			const response = await request.head(route);
			expect(response.status(), route).toBe(200);
			expect(response.headers()["strict-transport-security"], route).toBe(
				"max-age=31536000",
			);
		}
	});

	test("all prerendered routes hydrate without CSP violations", async ({
		browser,
	}) => {
		const routes = [
			...new Set([
				...localisedRoutes,
				"/",
				"/404.html",
				"/csp-test-missing-route",
			]),
		];
		const context = await browser.newContext({ baseURL: playwrightBaseURL });

		try {
			for (const route of routes) {
				const page = await context.newPage();
				await page.addInitScript(() => {
					const target = window as typeof window & {
						__cspViolations?: CspViolation[];
					};
					target.__cspViolations = [];
					document.addEventListener("securitypolicyviolation", (event) => {
						const violation = event as SecurityPolicyViolationEvent;
						target.__cspViolations?.push({
							directive: violation.effectiveDirective,
							blockedURI: violation.blockedURI,
							violatedDirective: violation.violatedDirective,
						});
					});
				});

				const cspConsoleErrors: string[] = [];
				page.on("console", (message) => {
					if (
						message.type() === "error" &&
						/Content Security Policy|Refused to (?:load|execute)/i.test(
							message.text(),
						)
					) {
						cspConsoleErrors.push(message.text());
					}
				});

				const response = await page.goto(route, { waitUntil: "load" });
				expect(response, route).not.toBeNull();
				expect(response!.status(), route).toBe(
					route === "/csp-test-missing-route" ? 404 : 200,
				);
				const responseHeaders = response!.headers();
				expect(responseHeaders["strict-transport-security"], route).toBe(
					"max-age=31536000",
				);
				expect(responseHeaders["x-content-type-options"], route).toBe(
					"nosniff",
				);
				expect(responseHeaders["referrer-policy"], route).toBe(
					"strict-origin-when-cross-origin",
				);
				expect(responseHeaders["x-frame-options"], route).toBe("DENY");
				const responseCsp = responseHeaders["content-security-policy"] ?? "";
				expect(responseCsp).toContain("script-src 'self'");
				if (route === "/404.html") {
					expect(responseHeaders["x-robots-tag"]).toBe("noindex, nofollow");
					await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
						"content",
						"noindex, nofollow",
					);
				}
				if (route === "/csp-test-missing-route") {
					await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
						"content",
						"noindex, nofollow",
					);
				}
				await expect(page.locator("body")).toBeVisible();
				await page.waitForLoadState("networkidle");

				const violations = await page.evaluate(() => {
					const target = window as typeof window & {
						__cspViolations?: CspViolation[];
					};
					return target.__cspViolations ?? [];
				});
				expect(violations, `${route} CSP violations`).toEqual([]);
				expect(cspConsoleErrors, `${route} CSP console errors`).toEqual([]);

				if (route === "/csp-test-missing-route") {
					const documentLanguage = await page
						.locator("html")
						.getAttribute("lang");
					expect(["en", "id"]).toContain(documentLanguage);

					const expectedHeading =
						documentLanguage === "id"
							? "Halaman tidak ditemukan"
							: "Page not found";
					await expect(
						page.getByRole("heading", {
							name: expectedHeading,
							exact: true,
						}),
					).toBeVisible();
				}
				await page.close();
			}
		} finally {
			await context.close();
		}
	});
});
