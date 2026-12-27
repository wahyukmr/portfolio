import { expect, test } from "@playwright/test";

import {
	cooknifyDetailPath,
	localisedRoutes,
	projectDetailPath,
} from "./support/routes";

test.describe("prerendered localized pages", () => {
	test("serves the English project listing and a project detail page", async ({
		page,
	}) => {
		const listingResponse = await page.goto("/en/projects");
		expect(listingResponse?.status()).toBe(200);
		await expect(
			page.getByRole("heading", { name: "Projects", exact: true }),
		).toBeVisible();

		await page
			.getByRole("link", {
				name: "E-commerce Analytics Dashboard",
				exact: true,
			})
			.click();

		await expect(page).toHaveURL(new RegExp(`${projectDetailPath}$`));
		await expect(
			page.getByRole("heading", {
				name: "E-commerce Analytics Dashboard",
				level: 1,
			}),
		).toBeVisible();

		await expect(
			page.getByRole("heading", { name: "Product Scope", level: 2 }),
		).toBeVisible();
	});

	test("renders the CookNify case study in both locales with safe outbound links", async ({
		page,
	}) => {
		const localizedCases = [
			{
				route: cooknifyDetailPath,
				title: "CookNify — Restaurant Catalog Web Application",
				section: "Context and Project Scope",
				demoLabel: "Open demo",
				sourceLabel: "View source",
			},
			{
				route: "/id/projects/cooknify",
				title: "CookNify — Aplikasi Katalog Restoran",
				section: "Konteks dan Cakupan Proyek",
				demoLabel: "Buka demo",
				sourceLabel: "Lihat kode sumber",
			},
		];

		for (const project of localizedCases) {
			await page.goto(project.route);
			await expect(
				page.getByRole("heading", { name: project.title, level: 1 }),
			).toBeVisible();
			await expect(
				page.getByRole("heading", { name: project.section, level: 2 }),
			).toBeVisible();

			const demoLink = page.getByRole("link", { name: project.demoLabel });
			await expect(demoLink).toHaveAttribute(
				"href",
				"https://cooknify.netlify.app/",
			);
			await expect(demoLink).toHaveAttribute("target", "_blank");
			await expect(demoLink).toHaveAttribute("rel", /noopener/);
			await expect(demoLink).toHaveAttribute("rel", /noreferrer/);

			const sourceLink = page.getByRole("link", { name: project.sourceLabel });
			await expect(sourceLink).toHaveAttribute(
				"href",
				"https://github.com/wahyukmr/CookNify__Catalog-Restaurant",
			);
			await expect(sourceLink).toHaveAttribute("target", "_blank");
			await expect(sourceLink).toHaveAttribute("rel", /noopener/);
			await expect(sourceLink).toHaveAttribute("rel", /noreferrer/);
		}
	});

	test("serves the Indonesian project listing and localized detail content", async ({
		page,
	}) => {
		const response = await page.goto("/id/projects");
		expect(response?.status()).toBe(200);
		await expect(
			page.getByRole("heading", { name: "Proyek", exact: true }),
		).toBeVisible();

		await page
			.getByRole("link", {
				name: "E-commerce Analytics Dashboard",
				exact: true,
			})
			.click();
		await expect(
			page.getByRole("heading", { name: "Cakupan Produk", level: 2 }),
		).toBeVisible();
	});

	test("language switch preserves the current project detail route", async ({
		page,
	}) => {
		await page.goto(projectDetailPath);
		await page.getByRole("link", { name: "Switch language to ID" }).click();

		await expect(page).toHaveURL(
			/\/id\/projects\/ecommerce-analytics-dashboard$/,
		);
		await expect(
			page.getByRole("heading", { name: "Cakupan Produk", level: 2 }),
		).toBeVisible();
	});

	test("renders canonical, hreflang, description, title, and robots metadata on localized routes", async ({
		page,
	}) => {
		test.setTimeout(45_000);
		const checkedSocialImagePaths = new Set<string>();

		for (const route of localisedRoutes) {
			await page.goto(route, { waitUntil: "domcontentloaded" });
			const canonical = `https://wahyukmr.netlify.app${route}`;
			const alternatePath = route.replace(
				/^\/(en|id)/,
				(_, lang) => `/${lang === "en" ? "id" : "en"}`,
			);
			const defaultPath = route.replace(/^\/id(?=\/|$)/, "/en");

			await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
				"href",
				canonical,
			);
			await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
				"href",
				`https://wahyukmr.netlify.app${route.startsWith("/id") ? defaultPath : route}`,
			);
			await expect(page.locator('link[hreflang="id"]')).toHaveAttribute(
				"href",
				`https://wahyukmr.netlify.app${route.startsWith("/id") ? route : alternatePath}`,
			);
			await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute(
				"href",
				`https://wahyukmr.netlify.app${defaultPath}`,
			);
			await expect(page.locator('meta[name="description"]')).toHaveAttribute(
				"content",
				/\S/,
			);
			await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
				"content",
				/\S/,
			);
			await expect(
				page.locator('meta[property="og:description"]'),
			).toHaveAttribute("content", /\S/);
			await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
				"content",
				canonical,
			);
			await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
				"content",
				"summary_large_image",
			);
			await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
				"content",
				/\S/,
			);
			await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
				"content",
				"index, follow",
			);
			await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
				"content",
				/^https:\/\/wahyukmr\.netlify\.app\/social\//,
			);
			const expectedImageAlt =
				route === "/id" || route.startsWith("/id/")
					? /(?:Ilustrasi|Diagram)/
					: /(?:Rose Signal|CookNify|E-commerce)/;
			await expect(
				page.locator('meta[property="og:image:alt"]'),
			).toHaveAttribute("content", expectedImageAlt);
			await expect(
				page.locator('meta[name="twitter:image:alt"]'),
			).toHaveAttribute("content", expectedImageAlt);
			await expect(
				page.locator('meta[property="og:image:width"]'),
			).toHaveAttribute("content", "1200");
			await expect(
				page.locator('meta[property="og:image:height"]'),
			).toHaveAttribute("content", "630");
			await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
				"content",
				/^https:\/\/wahyukmr\.netlify\.app\/social\//,
			);
			const socialImageUrl = await page
				.locator('meta[property="og:image"]')
				.getAttribute("content");
			expect(socialImageUrl).toBeTruthy();
			const socialImagePath = new URL(socialImageUrl!).pathname;
			if (!checkedSocialImagePaths.has(socialImagePath)) {
				const localSocialImageUrl = new URL(
					socialImagePath,
					page.url(),
				).toString();
				// HEAD checks the asset and MIME type without transferring its body.
				const socialImageResponse = await page.request.head(
					localSocialImageUrl,
					{ timeout: 8_000 },
				);
				expect(socialImageResponse.status()).toBe(200);
				expect(socialImageResponse.headers()["content-type"]).toMatch(
					socialImagePath.endsWith(".png") ? /image\/png/ : /image\/jpeg/,
				);
				checkedSocialImagePaths.add(socialImagePath);
			}
			await expect(page).toHaveTitle(/\S/);
		}
	});

	test("publishes valid Person and WebSite structured data on the homepage", async ({
		page,
	}) => {
		for (const route of ["/en", "/id"]) {
			await page.goto(route);
			const raw = await page
				.locator('script[type="application/ld+json"]')
				.textContent();
			expect(raw).toBeTruthy();
			const structuredData = JSON.parse(raw ?? "{}") as {
				"@context"?: string;
				"@graph"?: Array<Record<string, unknown>>;
			};
			expect(structuredData["@context"]).toBe("https://schema.org");
			expect(structuredData["@graph"]).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						"@type": "Person",
						name: "Wahyu Komarudin Hidayah",
						sameAs: ["https://github.com/wahyukmr"],
					}),
					expect.objectContaining({
						"@type": "WebSite",
						inLanguage: ["en", "id"],
					}),
				]),
			);
		}
	});

	test("project detail displays its cover image successfully when configured", async ({
		page,
	}) => {
		await page.goto(projectDetailPath);
		const cover = page.locator("article figure img");
		if ((await cover.count()) === 0) {
			test.skip(true, "This project detail has no configured cover image.");
		}
		await expect(cover).toHaveAttribute("alt", /\S/);
		await expect
			.poll(() => cover.evaluate((image: HTMLImageElement) => image.complete))
			.toBe(true);
		expect(
			await cover.evaluate((image: HTMLImageElement) => image.naturalWidth),
		).toBeGreaterThan(0);
	});
});
