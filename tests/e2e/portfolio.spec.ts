import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const projectDetailPath = "/en/projects/ecommerce-analytics-dashboard";
const cooknifyDetailPath = "/en/projects/cooknify";
const playwrightBaseURL = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? 4173}`;
const localisedRoutes = [
	"/en",
	"/en/about",
	"/en/projects",
	"/id",
	"/id/about",
	"/id/projects",
	projectDetailPath,
	"/id/projects/ecommerce-analytics-dashboard",
	cooknifyDetailPath,
	"/id/projects/cooknify",
];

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

		expect(page.url()).toContain(projectDetailPath);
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
		for (const route of localisedRoutes) {
			await page.goto(route);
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
				/\S+/,
			);
			await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
				"content",
				/\S+/,
			);
			await expect(
				page.locator('meta[property="og:description"]'),
			).toHaveAttribute("content", /\S+/);
			await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
				"content",
				canonical,
			);
			await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
				"content",
				/^(summary|summary_large_image)$/,
			);
			await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
				"content",
				/\S+/,
			);
			await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
				"content",
				"index, follow",
			);
			await expect(page).toHaveTitle(/\S+/);
		}
	});

	test("project detail displays its cover image successfully when configured", async ({
		page,
	}) => {
		await page.goto(projectDetailPath);
		const cover = page.locator("article figure img");
		if ((await cover.count()) === 0) test.skip();
		await expect(cover).toHaveAttribute("alt", /\S+/);
		await expect
			.poll(() => cover.evaluate((image: HTMLImageElement) => image.complete))
			.toBe(true);
		expect(
			await cover.evaluate((image: HTMLImageElement) => image.naturalWidth),
		).toBeGreaterThan(0);
	});
});

test.describe("language selection", () => {
	test("language switch preserves the current route from Indonesian to English", async ({
		page,
	}) => {
		await page.goto("/id/projects/ecommerce-analytics-dashboard");
		await page.getByRole("link", { name: "Ganti bahasa ke EN" }).click();
		await expect(page).toHaveURL(
			/\/en\/projects\/ecommerce-analytics-dashboard$/,
		);
		await expect(
			page.getByRole("heading", { name: "Product Scope", level: 2 }),
		).toBeVisible();
	});

	test("root route falls back to browser language when local storage is unavailable", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			baseURL: playwrightBaseURL,
			locale: "id-ID",
		});
		const page = await context.newPage();
		await page.addInitScript(() => {
			Object.defineProperty(window, "localStorage", {
				configurable: true,
				get() {
					throw new DOMException("Storage disabled", "SecurityError");
				},
			});
		});
		try {
			await page.goto("/");
			await expect(page).toHaveURL(/\/id$/);
		} finally {
			await context.close();
		}
	});

	test("root route respects a stored language preference", async ({ page }) => {
		await page.addInitScript(() => {
			localStorage.setItem("preferred_lang", "id");
		});
		await page.goto("/");

		await expect(page).toHaveURL(/\/id$/);
		await expect(
			page.getByRole("heading", {
				name: "Saya membangun antarmuka web dan sistem di sisi browser.",
			}),
		).toBeVisible();
	});

	test("root route falls back to the browser language when stored preference is invalid", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			baseURL: playwrightBaseURL,
			locale: "id-ID",
		});
		const page = await context.newPage();
		await page.addInitScript(() => {
			localStorage.setItem("preferred_lang", "fr");
		});
		try {
			await page.goto("/");
			await expect(page).toHaveURL(/\/id$/);
		} finally {
			await context.close();
		}
	});

	test("root route defaults to English for unsupported browser locales", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			baseURL: playwrightBaseURL,
			locale: "ja-JP",
		});
		const page = await context.newPage();
		try {
			await page.goto("/");
			await expect(page).toHaveURL(/\/en$/);
		} finally {
			await context.close();
		}
	});
});

test.describe("theme preference", () => {
	test("theme preference persists after changing it and reloading", async ({
		page,
	}) => {
		await page.goto("/en");
		await page.evaluate(() => localStorage.setItem("theme", "light"));
		await page.reload();

		await page.getByRole("button", { name: "Switch to dark mode" }).click();
		await expect(page.locator("html")).toHaveClass(/dark/);
		await expect
			.poll(() => page.evaluate(() => localStorage.getItem("theme")))
			.toBe("dark");

		await page.reload();
		await expect(page.locator("html")).toHaveClass(/dark/);
	});

	test("falls back to system color scheme for an invalid stored value", async ({
		page,
	}) => {
		await page.emulateMedia({ colorScheme: "dark" });
		await page.addInitScript(() => localStorage.setItem("theme", "invalid"));
		await page.goto("/en");
		await expect(page.locator("html")).toHaveClass(/dark/);
	});

	test("system theme updates when the operating system preference changes", async ({
		page,
	}) => {
		await page.emulateMedia({ colorScheme: "light" });
		await page.addInitScript(() => localStorage.setItem("theme", "system"));
		await page.goto("/en");
		await expect(
			page.getByRole("button", { name: "Switch to dark mode" }),
		).toBeVisible();
		await expect(page.locator("html")).not.toHaveClass(/dark/);

		await page.emulateMedia({ colorScheme: "dark" });
		await expect(page.locator("html")).toHaveClass(/dark/);
	});

	test("synchronizes a theme change made in another same-origin tab", async ({
		page,
	}) => {
		await page.goto("/en");
		await expect(
			page.getByRole("button", { name: "Switch to dark mode" }),
		).toBeVisible();

		const secondPage = await page.context().newPage();
		try {
			await secondPage.goto("/en");
			await secondPage.evaluate(() => localStorage.setItem("theme", "dark"));
			await expect(page.locator("html")).toHaveClass(/dark/);
		} finally {
			await secondPage.close();
		}
	});

	test("keeps theme toggling usable when local storage writes fail", async ({
		page,
	}) => {
		await page.addInitScript(() => {
			const originalSetItem = Storage.prototype.setItem;
			Storage.prototype.setItem = function (key, value) {
				if (key === "theme")
					throw new DOMException("Storage disabled", "QuotaExceededError");
				return originalSetItem.call(this, key, value);
			};
		});
		await page.goto("/en");
		await page.getByRole("button", { name: "Switch to dark mode" }).click();
		await expect(page.locator("html")).toHaveClass(/dark/);
	});

	test("the page remains usable when local storage access throws", async ({
		page,
	}) => {
		await page.addInitScript(() => {
			Object.defineProperty(window, "localStorage", {
				configurable: true,
				get() {
					throw new DOMException("Storage disabled", "SecurityError");
				},
			});
		});
		await page.goto("/en");
		await expect(
			page.getByRole("heading", {
				name: "I build web interfaces and browser-side systems.",
			}),
		).toBeVisible();
		await expect(
			page.getByRole("navigation").getByRole("link", { name: "Projects" }),
		).toBeVisible();
	});
});

test.describe("navigation and responsive behavior", () => {
	test("mobile navigation opens, closes with Escape, and restores focus in both locales", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		for (const locale of [
			{
				route: "/en",
				openLabel: "Open navigation menu",
				navLabel: "Primary navigation",
				aboutLabel: "About",
			},
			{
				route: "/id",
				openLabel: "Buka menu navigasi",
				navLabel: "Navigasi utama",
				aboutLabel: "Tentang",
			},
		]) {
			await page.goto(locale.route);
			const menuButton = page.locator(
				'button[aria-controls="mobile-navigation"]',
			);
			await expect(menuButton).toHaveAttribute("aria-label", locale.openLabel);
			await menuButton.click();
			await expect(menuButton).toHaveAttribute("aria-expanded", "true");

			const navigation = page.getByRole("navigation", {
				name: locale.navLabel,
			});
			await expect(
				navigation.getByRole("link", { name: locale.aboutLabel }),
			).toBeVisible();

			await page.keyboard.press("Escape");
			await expect(menuButton).toHaveAttribute("aria-expanded", "false");
			await expect(menuButton).toBeFocused();
		}
	});

	test("mobile navigation closes after selecting a route", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/en");
		const menuButton = page.locator(
			'button[aria-controls="mobile-navigation"]',
		);
		await menuButton.click();
		await page
			.getByRole("navigation", { name: "Primary navigation" })
			.getByRole("link", { name: "Projects" })
			.click();
		await expect(page).toHaveURL(/\/en\/projects$/);
		await expect(menuButton).toHaveAttribute("aria-expanded", "false");
	});

	test("skip-to-content link receives focus first and targets main content", async ({
		page,
	}) => {
		await page.goto("/en");
		await page.keyboard.press("Tab");
		const skipLink = page.locator('a[href="#main-content"]');
		await expect(skipLink).toBeFocused();
		await expect(skipLink).toBeVisible();
		await page.keyboard.press("Enter");
		await expect(page.locator("#main-content")).toBeFocused();
	});

	test("does not introduce horizontal overflow across locales, listings, and project details", async ({
		page,
	}) => {
		const responsiveRoutes = [
			"/en",
			"/id",
			"/en/projects",
			"/id/projects",
			projectDetailPath,
			"/id/projects/ecommerce-analytics-dashboard",
			cooknifyDetailPath,
			"/id/projects/cooknify",
		];
		for (const width of [320, 360, 390, 768, 1024, 1280, 1440]) {
			for (const route of responsiveRoutes) {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(route);
				const dimensions = await page.evaluate(() => ({
					viewport: document.documentElement.clientWidth,
					content: document.documentElement.scrollWidth,
				}));
				expect(
					dimensions.content,
					`Horizontal overflow on ${route} at ${width}px`,
				).toBeLessThanOrEqual(dimensions.viewport);
			}
		}
	});

	test("keeps the static hero illustration when reduced motion is requested", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/en");
		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		expect(await page.locator(".hero-visual canvas").count()).toBe(0);
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"static",
		);
	});

	test("falls back to the static illustration when WebGL is unavailable", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			baseURL: playwrightBaseURL,
			viewport: { width: 1440, height: 1000 },
		});
		const page = await context.newPage();
		await page.addInitScript(() => {
			const originalGetContext = HTMLCanvasElement.prototype.getContext;
			HTMLCanvasElement.prototype.getContext = function (
				this: HTMLCanvasElement,
				type: string,
				...args: unknown[]
			) {
				if (["webgl", "webgl2", "experimental-webgl"].includes(type)) {
					return null;
				}
				return Reflect.apply(originalGetContext, this, [type, ...args]);
			} as HTMLCanvasElement["getContext"];
		});
		try {
			await page.goto("/en");
			await page.locator(".hero-visual").scrollIntoViewIfNeeded();
			await expect(page.locator(".hero-visual")).toHaveAttribute(
				"data-scene-state",
				"fallback",
				{ timeout: 10_000 },
			);
			await expect(page.locator(".hero-visual__fallback")).toBeVisible();
			await expect(page.locator(".hero-visual canvas")).toHaveCount(0);
		} finally {
			await context.close();
		}
	});
});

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

test.describe("automated accessibility audit", () => {
	test("has no WCAG 2.1 A/AA violations on representative public routes", async ({
		page,
	}) => {
		const routes = [...localisedRoutes, "/this-route-does-not-exist"];
		const violationsByRoute: Record<string, unknown[]> = {};

		for (const route of routes) {
			await page.goto(route);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
				.analyze();
			if (results.violations.length > 0) {
				violationsByRoute[route] = results.violations.map((violation) => ({
					id: violation.id,
					impact: violation.impact,
					help: violation.help,
					nodes: violation.nodes.map((node) => ({
						target: node.target,
						html: node.html,
						failureSummary: node.failureSummary,
					})),
				}));
			}
		}

		await page.setViewportSize({ width: 390, height: 844 });
		for (const route of ["/en", "/id"]) {
			await page.goto(route);
			await page.locator('button[aria-controls="mobile-navigation"]').click();
			const mobileMenuResults = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
				.analyze();
			if (mobileMenuResults.violations.length > 0) {
				violationsByRoute[`${route} (mobile navigation open)`] =
					mobileMenuResults.violations.map((violation) => ({
						id: violation.id,
						impact: violation.impact,
						help: violation.help,
						nodes: violation.nodes.map((node) => ({
							target: node.target,
							html: node.html,
							failureSummary: node.failureSummary,
						})),
					}));
			}
		}

		expect(
			violationsByRoute,
			"Accessibility violations by route and menu state",
		).toEqual({});
	});
});
