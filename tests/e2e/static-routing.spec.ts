import { expect, test } from "@playwright/test";

import {
	localisedRoutes,
	playwrightBaseURL,
	projectDetailPath,
} from "./support/routes";

test.describe("browser runtime and static routing", () => {
	test("static server supports HEAD, directory indexes, and rejects unsupported methods", async ({
		request,
	}) => {
		const head = await request.head("/en");
		expect(head.status()).toBe(200);
		expect(head.headers()["x-content-type-options"]).toBe("nosniff");
		expect(head.headers()["referrer-policy"]).toBe(
			"strict-origin-when-cross-origin",
		);
		expect(head.headers()["x-frame-options"]).toBe("DENY");
		expect(head.headers()["content-security-policy"]).toContain(
			"script-src 'self'",
		);
		expect(head.headers()["content-type"]).toContain("text/html");

		const trailingSlash = await request.get("/en/projects/");
		expect(trailingSlash.status()).toBe(200);
		expect(await trailingSlash.text()).toContain("Projects");

		const post = await request.post("/en");
		expect(post.status()).toBe(405);
		expect(post.headers().allow).toBe("GET, HEAD");
	});

	test("static server rejects encoded path traversal and malformed paths", async ({
		request,
	}) => {
		for (const pathname of [
			"/%2e%2e%2foutside.txt",
			"/%2e%2e%5coutside.txt",
			"/%E0%A4%A",
		]) {
			const response = await request.get(pathname);
			expect(response.status(), pathname).toBe(400);
			expect(await response.text()).toBe("Bad Request");
		}
	});

	test("serves robots, sitemap, and configured favicon assets", async ({
		request,
	}) => {
		const robots = await request.get("/robots.txt");
		expect(robots.status()).toBe(200);
		expect(await robots.text()).toContain(
			"Sitemap: https://wahyukmr.netlify.app/sitemap.xml",
		);

		const sitemap = await request.get("/sitemap.xml");
		expect(sitemap.status()).toBe(200);
		const sitemapXml = await sitemap.text();
		for (const route of localisedRoutes) {
			expect(sitemapXml).toContain(`https://wahyukmr.netlify.app${route}`);
		}
		expect(sitemapXml).not.toMatch(/<loc>[^<]*\/404(?:\/|<)/i);

		for (const faviconPath of [
			"/favicon-32x32.png",
			"/favicon-96x96.png",
			"/apple-icon-180x180.png",
		]) {
			const favicon = await request.get(faviconPath);
			expect(favicon.status(), faviconPath).toBe(200);
			expect(favicon.headers()["content-type"], faviconPath).toContain(
				"image/png",
			);
			expect(favicon.headers()["x-content-type-options"]).toBe("nosniff");
		}

		for (const privatePath of ["/_headers", "/%5Fheaders"]) {
			const privateHeadersFile = await request.get(privatePath);
			expect(privateHeadersFile.status(), privatePath).toBe(404);
		}

		const notFoundStylesheet = await request.get("/404.css");
		expect(notFoundStylesheet.status()).toBe(200);
		expect(notFoundStylesheet.headers()["content-type"]).toContain("text/css");

		const dotTexture = await request.get("/assets/grid-dot.svg");
		expect(dotTexture.status()).toBe(200);
		expect(dotTexture.headers()["content-type"]).toContain("image/svg+xml");
		expect(await dotTexture.text()).toContain("<svg");
	});

	test("keeps the root language chooser usable without JavaScript", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			baseURL: playwrightBaseURL,
			javaScriptEnabled: false,
		});
		const page = await context.newPage();
		try {
			const response = await page.goto("/");
			expect(response?.status()).toBe(200);
			await expect(
				page.getByRole("navigation", { name: "Language selection" }),
			).toBeVisible();
			await expect(page.getByRole("link", { name: "English" })).toHaveAttribute(
				"href",
				"/en",
			);
			await expect(
				page.getByRole("link", { name: "Bahasa Indonesia" }),
			).toHaveAttribute("href", "/id");
			await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
				"content",
				"noindex, nofollow",
			);
		} finally {
			await context.close();
		}
	});

	test("keeps prerendered route content available when JavaScript is disabled", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			baseURL: playwrightBaseURL,
			javaScriptEnabled: false,
		});
		const page = await context.newPage();
		try {
			const response = await page.goto(projectDetailPath);
			expect(response?.status()).toBe(200);
			await expect(
				page.getByRole("heading", {
					name: "E-commerce Analytics Dashboard",
					level: 1,
				}),
			).toBeVisible();
			await expect(
				page.getByRole("heading", { name: "Product Scope", level: 2 }),
			).toBeVisible();
			const revealStates = await page
				.locator("[data-reveal]")
				.evaluateAll((elements) =>
					elements.map((element) => ({
						opacity: Number.parseFloat(getComputedStyle(element).opacity),
						active: element.getAttribute("data-reveal-active"),
						revealed: element.getAttribute("data-revealed"),
					})),
				);
			expect(revealStates.length).toBeGreaterThan(0);
			expect(revealStates.every((state) => state.opacity > 0.99)).toBe(true);
			expect(revealStates.every((state) => state.active === null)).toBe(true);
			expect(revealStates.every((state) => state.revealed === null)).toBe(true);
		} finally {
			await context.close();
		}
	});

	test("primary localized routes load without uncaught browser errors", async ({
		page,
	}) => {
		const pageErrors: string[] = [];
		page.on("pageerror", (error) => pageErrors.push(error.message));
		for (const route of localisedRoutes) {
			const response = await page.goto(route);
			expect(response?.status(), `Unexpected status for ${route}`).toBe(200);
			await expect(page.locator("body")).not.toBeEmpty();
		}
		expect(pageErrors).toEqual([]);
	});

	test("applies exact document CSP to every prerendered route alias", async ({
		request,
	}) => {
		const routeGroups = [
			["/", "/index.html"],
			["/en", "/en/", "/en/index.html"],
			["/id", "/id/", "/id/index.html"],
			[
				"/en/projects/cooknify",
				"/en/projects/cooknify/",
				"/en/projects/cooknify/index.html",
			],
		];

		for (const routeGroup of routeGroups) {
			let expectedCsp: string | undefined;
			for (const routePath of routeGroup) {
				const response = await request.head(routePath);
				expect(response.status(), routePath).toBe(200);
				const headers = response.headers();
				const csp = headers["content-security-policy"];
				expect(csp, `${routePath} CSP`).toContain("script-src 'self'");
				expect(headers["x-content-type-options"]).toBe("nosniff");
				if (expectedCsp === undefined) expectedCsp = csp;
				else expect(csp, `${routePath} alias CSP`).toBe(expectedCsp);
			}
		}

		const notFound = await request.head("/404.html");
		const fallback = await request.head("/missing-route-for-csp");
		expect(notFound.status()).toBe(200);
		expect(notFound.headers()["x-robots-tag"]).toBe("noindex, nofollow");
		expect(notFound.headers()["cache-control"]).toBe("no-cache");
		expect(fallback.status()).toBe(404);
		expect(fallback.headers()["x-robots-tag"]).toBeUndefined();
		expect(fallback.headers()["content-security-policy"]).toBe(
			notFound.headers()["content-security-policy"],
		);
		const fallbackPage = await request.get("/missing-route-for-csp");
		expect(fallbackPage.status()).toBe(404);
		expect(await fallbackPage.text()).toContain(
			'name="robots" content="noindex, nofollow"',
		);

		const internalFallback = await request.get("/__spa-fallback.html");
		expect(internalFallback.status()).toBe(404);
		expect(await internalFallback.text()).toContain("Page not found");
	});

	test("unknown paths return the static 404 response and noindex metadata", async ({
		page,
	}) => {
		const response = await page.goto("/this-route-does-not-exist");
		expect(response?.status()).toBe(404);
		await expect(
			page.getByRole("heading", { name: "Page not found" }),
		).toBeVisible();
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
			"content",
			"noindex, nofollow",
		);
		await expect(
			page.getByRole("link", { name: "Back to home" }),
		).toHaveAttribute("href", "/en");
	});

	test("unknown project slugs return the static 404 response", async ({
		page,
	}) => {
		for (const route of [
			"/en/projects/project-that-does-not-exist",
			"/id/projects/project-that-does-not-exist",
		]) {
			const response = await page.goto(route);
			expect(response?.status(), route).toBe(404);
			await expect(
				page.getByRole("heading", {
					name: /Page not found|Halaman tidak ditemukan/i,
				}),
			).toBeVisible();
		}
	});

	test("client-side navigation to an unknown project slug uses the route 404 boundary", async ({
		page,
	}) => {
		const cases = [
			{
				listing: "/en/projects",
				target: "/en/projects/project-that-does-not-exist",
				heading: "Page not found",
				home: "/en",
			},
			{
				listing: "/id/projects",
				target: "/id/projects/project-that-does-not-exist",
				heading: "Halaman tidak ditemukan",
				home: "/id",
			},
		];

		for (const testCase of cases) {
			await page.goto(testCase.listing);
			await page.waitForFunction(() => {
				const state = window.history.state as { idx?: unknown } | null;
				return typeof state?.idx === "number";
			});
			await page.evaluate((targetPath) => {
				const currentState = (window.history.state ?? {}) as {
					idx?: number;
					[key: string]: unknown;
				};
				window.history.pushState(
					{
						...currentState,
						idx: (currentState.idx ?? 0) + 1,
						key: "playwright-project-not-found",
					},
					"",
					targetPath,
				);
				window.dispatchEvent(
					new PopStateEvent("popstate", { state: window.history.state }),
				);
			}, testCase.target);

			await expect(page).toHaveURL(new RegExp(`${testCase.target}$`));
			await expect(
				page.getByRole("heading", { name: testCase.heading }),
			).toBeVisible();
			await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
				"content",
				"noindex, nofollow",
			);
			await expect(page.locator(`a[href="${testCase.home}"]`)).toBeVisible();
		}
	});

	test("unsupported locale prefixes return the static 404 response", async ({
		page,
	}) => {
		const response = await page.goto("/fr/projects");
		expect(response?.status()).toBe(404);
		await expect(
			page.getByRole("heading", { name: "Page not found" }),
		).toBeVisible();
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
			"content",
			"noindex, nofollow",
		);
	});
});
