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
