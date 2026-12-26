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
		if ((await cover.count()) === 0) test.skip();
		await expect(cover).toHaveAttribute("alt", /\S/);
		await expect
			.poll(() => cover.evaluate((image: HTMLImageElement) => image.complete))
			.toBe(true);
		expect(
			await cover.evaluate((image: HTMLImageElement) => image.naturalWidth),
		).toBeGreaterThan(0);
	});
});

test.describe("Nexus Operator hero", () => {
	test("renders the bilingual hero composition and primary navigation actions", async ({
		page,
	}) => {
		await page.goto("/id");

		await expect(
			page.getByRole("heading", {
				name: "Menyatukan desain, interaksi, dan engineering.",
			}),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: "Jelajahi karya" }),
		).toHaveAttribute("href", "/id/projects");
		await expect(
			page.getByRole("link", { name: "Kenali pendekatan saya" }),
		).toHaveAttribute("href", "/id/about");
		await expect(page.getByText("NEXUS OPERATOR")).toBeVisible();
		await expect(page.locator(".nexus-hero__visual-stage")).toBeVisible();
	});

	test("keeps the static operator illustration available on small viewports", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/en");

		await expect(
			page.getByRole("heading", {
				name: "Where interface meets interaction.",
			}),
		).toBeVisible();
		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		await expect(page.locator(".nexus-hero__visual-stage")).toBeVisible();
		await expect(
			page.getByRole("navigation", { name: "Primary navigation" }),
		).toBeVisible();
	});

	test("keeps the visual static when reduced motion is requested", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.goto("/en");

		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"static",
		);
		const revealStates = await page
			.locator("[data-reveal]")
			.evaluateAll((elements) =>
				elements.map((element) => ({
					active: element.getAttribute("data-reveal-active"),
					revealed: element.getAttribute("data-revealed"),
					opacity: Number.parseFloat(getComputedStyle(element).opacity),
				})),
			);
		expect(revealStates.length).toBeGreaterThan(0);
		expect(revealStates.every((state) => state.active === null)).toBe(true);
		expect(revealStates.every((state) => state.revealed === "true")).toBe(true);
		expect(revealStates.every((state) => state.opacity > 0.99)).toBe(true);
	});

	test("keeps reveals visible when IntersectionObserver is unavailable", async ({
		page,
	}) => {
		await page.addInitScript(() => {
			Object.defineProperty(window, "IntersectionObserver", {
				configurable: true,
				value: undefined,
			});
		});
		await page.goto("/en/projects");

		const reveals = page.locator("[data-reveal]");
		await expect(reveals).not.toHaveCount(0);

		await expect
			.poll(() =>
				reveals.evaluateAll((elements) =>
					elements.map((element) => ({
						active: element.getAttribute("data-reveal-active"),
						revealed: element.getAttribute("data-revealed"),
						opacity: Number.parseFloat(getComputedStyle(element).opacity),
					})),
				),
			)
			.toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						active: null,
						revealed: "true",
					}),
				]),
			);

		const revealStates = await reveals.evaluateAll((elements) =>
			elements.map((element) => ({
				active: element.getAttribute("data-reveal-active"),
				revealed: element.getAttribute("data-revealed"),
				opacity: Number.parseFloat(getComputedStyle(element).opacity),
			})),
		);
		expect(revealStates.every((state) => state.active === null)).toBe(true);
		expect(revealStates.every((state) => state.revealed === "true")).toBe(true);
		expect(revealStates.every((state) => state.opacity > 0.99)).toBe(true);
	});

	test("recovers when IntersectionObserver construction fails", async ({
		page,
	}) => {
		await page.addInitScript(() => {
			Object.defineProperty(window, "IntersectionObserver", {
				configurable: true,
				value: class {
					constructor() {
						throw new Error("observer unavailable");
					}
				},
			});
		});
		await page.goto("/en/projects");

		const reveals = page.locator("[data-reveal]");
		await expect(reveals).not.toHaveCount(0);

		await expect
			.poll(() =>
				reveals.evaluateAll((elements) =>
					elements.every(
						(element) =>
							element.getAttribute("data-reveal-active") === null &&
							element.getAttribute("data-revealed") === "true" &&
							Number.parseFloat(getComputedStyle(element).opacity) > 0.99,
					),
				),
			)
			.toBe(true);
	});

	test("keeps WebGL disabled when the visitor requests data saving", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.addInitScript(() => {
			Object.defineProperty(navigator, "connection", {
				configurable: true,
				value: { saveData: true, effectiveType: "4g" },
			});
		});
		await page.goto("/en");

		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"static",
		);
		await expect(page.locator(".hero-scene-host canvas")).toHaveCount(0);
	});

	test("selects the constrained 3D profile on modest desktop hardware", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.addInitScript(() => {
			Object.defineProperty(navigator, "deviceMemory", {
				configurable: true,
				value: 4,
			});
			Object.defineProperty(navigator, "hardwareConcurrency", {
				configurable: true,
				value: 4,
			});
		});
		await page.goto("/en");

		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-quality",
			"constrained",
		);
	});

	test("allows adaptive 3D on a capable touch-first tablet viewport", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			baseURL: playwrightBaseURL,
			viewport: { width: 834, height: 1112 },
			isMobile: true,
			hasTouch: true,
		});
		const page = await context.newPage();
		await page.addInitScript(() => {
			Object.defineProperty(navigator, "deviceMemory", {
				configurable: true,
				value: 8,
			});
			Object.defineProperty(navigator, "hardwareConcurrency", {
				configurable: true,
				value: 8,
			});
		});
		try {
			await page.goto("/en");
			await page.locator(".hero-visual").scrollIntoViewIfNeeded();
			await expect(page.locator(".hero-visual")).toHaveAttribute(
				"data-scene-quality",
				"constrained",
			);
			await expect(page.locator(".hero-visual")).toHaveAttribute(
				"data-scene-state",
				/^(loading|ready|fallback)$/,
				{ timeout: 10_000 },
			);
		} finally {
			await context.close();
		}
	});

	test("retains one ready WebGL canvas across Home and Projects navigation", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.goto("/en", {
			waitUntil: "domcontentloaded",
		});
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			/^(ready|fallback)$/,
			{ timeout: 15_000 },
		);
		const sceneState = await page
			.locator(".hero-visual")
			.getAttribute("data-scene-state");
		if (sceneState !== "ready") {
			test.skip(
				true,
				"The test browser does not provide a working WebGL context.",
			);
		}

		const canvas = page.locator(".hero-scene-host canvas");
		await expect(canvas).toHaveCount(1);
		const instanceToken = `hero-${Date.now()}`;
		await canvas.evaluate((element, token) => {
			element.setAttribute("data-persistence-token", token);
		}, instanceToken);

		const initialHostTop = await page
			.locator(".hero-scene-host")
			.evaluate((element) => element.style.top);
		await page.evaluate(() => {
			document.documentElement.style.scrollBehavior = "auto";
			window.scrollTo(0, 180);
		});
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(180);
		const [scrolledAnchor, scrolledHost, scrolledHostTop] = await Promise.all([
			page.locator(".hero-visual").boundingBox(),
			page.locator(".hero-scene-host").boundingBox(),
			page.locator(".hero-scene-host").evaluate((element) => element.style.top),
		]);
		expect(scrolledAnchor).not.toBeNull();
		expect(scrolledHost).not.toBeNull();
		expect(scrolledHostTop).toBe(initialHostTop);
		expect(scrolledHost!.y).toBeCloseTo(scrolledAnchor!.y, 0);

		await page
			.getByRole("navigation", { name: "Primary navigation" })
			.getByRole("link", { name: "Projects", exact: true })
			.click();
		await expect(page).toHaveURL(/\/en\/projects$/);
		await expect(page.locator(".hero-scene-host")).toHaveAttribute(
			"data-visible",
			"false",
		);
		await expect(page.locator(".hero-scene-host")).toHaveAttribute(
			"data-scene-state",
			"static",
		);
		await expect(page.locator(".hero-scene-host")).toHaveCSS(
			"visibility",
			"hidden",
		);
		await expect(page.locator(".hero-scene-host")).toHaveCSS("opacity", "0");
		await expect(canvas).toHaveCount(1);
		await expect(canvas).toHaveAttribute(
			"data-persistence-token",
			instanceToken,
		);

		await page
			.getByRole("navigation", { name: "Primary navigation" })
			.getByRole("link", { name: "Home", exact: true })
			.click();
		await expect(page).toHaveURL(/\/en$/);
		await expect(page.locator(".hero-scene-host")).toHaveAttribute(
			"data-visible",
			"true",
		);
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"ready",
		);
		await expect(page.locator(".hero-visual__fallback-layer")).toHaveAttribute(
			"data-visible",
			"false",
		);
		await expect(canvas).toHaveCount(1);
		await expect(canvas).toHaveAttribute(
			"data-persistence-token",
			instanceToken,
		);

		const [anchorFrame, canvasFrame] = await Promise.all([
			page.locator(".hero-visual").boundingBox(),
			page.locator(".hero-scene-host").boundingBox(),
		]);
		expect(anchorFrame).not.toBeNull();
		expect(canvasFrame).not.toBeNull();
		expect(canvasFrame!.width).toBeGreaterThan(anchorFrame!.width);
		expect(canvasFrame!.height).toBeCloseTo(anchorFrame!.height, 0);
		expect(canvasFrame!.x + canvasFrame!.width / 2).toBeCloseTo(
			anchorFrame!.x + anchorFrame!.width / 2,
			0,
		);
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
				name: "Menyatukan desain, interaksi, dan engineering.",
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
				name: "Where interface meets interaction.",
			}),
		).toBeVisible();
		await expect(
			page.getByRole("navigation").getByRole("link", { name: "Projects" }),
		).toBeVisible();
	});
});

test("client-side route navigation animates only the localized route content", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/en");

	const supportsViewTransitions = await page.evaluate(
		() => typeof document.startViewTransition === "function",
	);
	expect(supportsViewTransitions).toBe(true);

	// Extend the transition only in this test so the animation event can be observed reliably.
	await page.addStyleTag({
		content: `
				::view-transition-group(.portfolio-route-transition),
				::view-transition-old(.portfolio-route-transition),
				::view-transition-new(.portfolio-route-transition) {
					animation-duration: 600ms !important;
				}
			`,
	});

	await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		eventStore.__portfolioRouteTransitionAnimations = [];

		window.addEventListener(
			"animationstart",
			(event) => {
				const pseudoElement = (event as AnimationEvent).pseudoElement;
				if (pseudoElement.includes("view-transition")) {
					eventStore.__portfolioRouteTransitionAnimations?.push(pseudoElement);
				}
			},
			true,
		);
	});

	await page
		.getByTestId("mobile-tab-bar")
		.getByRole("link", { name: "Projects" })
		.click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	await expect(
		page.getByRole("heading", { name: "Projects", exact: true }),
	).toBeVisible();

	await expect
		.poll(
			() =>
				page.evaluate(() => {
					const eventStore = window as Window & {
						__portfolioRouteTransitionAnimations?: string[];
					};
					return eventStore.__portfolioRouteTransitionAnimations ?? [];
				}),
			{ intervals: [100], timeout: 1_500 },
		)
		.toEqual(
			expect.arrayContaining([
				expect.stringMatching(/^::view-transition-new\((?!root\)).+\)$/),
			]),
		);

	const animations = await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		return eventStore.__portfolioRouteTransitionAnimations ?? [];
	});
	expect(
		animations.some((pseudoElement) => pseudoElement.includes("(root)")),
	).toBe(false);
});

test("includes the persistent hero scene in Home route transitions", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/en", { waitUntil: "domcontentloaded" });
	await expect(page.locator(".hero-visual")).toHaveAttribute(
		"data-scene-state",
		/^(ready|fallback)$/,
		{ timeout: 15_000 },
	);
	const initialSceneState = await page
		.locator(".hero-visual")
		.getAttribute("data-scene-state");
	if (initialSceneState !== "ready") {
		test.skip(
			true,
			"The test browser does not provide a working WebGL context.",
		);
	}
	await expect(page.locator(".hero-scene-host canvas")).toHaveCount(1);

	await page.addStyleTag({
		content: `
			::view-transition-group(.hero-scene-route-transition),
			::view-transition-old(.hero-scene-route-transition),
			::view-transition-new(.hero-scene-route-transition) {
				animation-duration: 600ms !important;
			}
		`,
	});

	await page.evaluate(() => {
		const eventStore = window as Window & {
			__heroSceneTransitionAnimations?: string[];
		};
		eventStore.__heroSceneTransitionAnimations = [];
		document.addEventListener(
			"animationstart",
			(event) => {
				const pseudoElement = (event as AnimationEvent).pseudoElement;
				if (pseudoElement.includes("view-transition")) {
					eventStore.__heroSceneTransitionAnimations?.push(pseudoElement);
				}
			},
			true,
		);
	});

	await page
		.getByRole("navigation", { name: "Primary navigation" })
		.getByRole("link", { name: "Projects", exact: true })
		.click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	await expect(page.locator(".hero-scene-host")).toHaveAttribute(
		"data-visible",
		"false",
	);

	const readSceneTransitionAnimations = () =>
		page.evaluate(() => {
			const eventStore = window as Window & {
				__heroSceneTransitionAnimations?: string[];
			};
			return eventStore.__heroSceneTransitionAnimations ?? [];
		});

	await expect
		.poll(readSceneTransitionAnimations, {
			intervals: [50, 100, 150],
			timeout: 1_500,
		})
		.toEqual(
			expect.arrayContaining([
				expect.stringMatching(
					/::view-transition-old\(.*hero-scene-route-transition.*\)/,
				),
			]),
		);

	// Wait for the first transition to finish before starting the return navigation.
	await page.evaluate(async () => {
		const transitionDocument = document as Document & {
			activeViewTransition?: { finished: Promise<void> } | null;
		};
		await transitionDocument.activeViewTransition?.finished;
	});

	await page
		.getByRole("navigation", { name: "Primary navigation" })
		.getByRole("link", { name: "Home", exact: true })
		.click();
	await expect(page).toHaveURL(/\/en$/);
	await expect(page.locator(".hero-scene-host")).toHaveAttribute(
		"data-visible",
		"true",
	);

	await expect
		.poll(readSceneTransitionAnimations, {
			intervals: [50, 100, 150],
			timeout: 1_500,
		})
		.toEqual(
			expect.arrayContaining([
				expect.stringMatching(
					/::view-transition-new\(.*hero-scene-route-transition.*\)/,
				),
			]),
		);
});

test("route navigation remains functional when the View Transition API is unavailable", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(document, "startViewTransition", {
			configurable: true,
			value: undefined,
		});
	});

	await page.goto("/en");
	await page.getByRole("link", { name: "Explore selected work" }).click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	await expect(
		page.getByRole("heading", { name: "Projects", exact: true }),
	).toBeVisible();
});

test("route transitions are disabled when reduced motion is requested", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/en");

	await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		eventStore.__portfolioRouteTransitionAnimations = [];
		window.addEventListener(
			"animationstart",
			(event) => {
				const pseudoElement = (event as AnimationEvent).pseudoElement;
				if (pseudoElement.includes("view-transition")) {
					eventStore.__portfolioRouteTransitionAnimations?.push(pseudoElement);
				}
			},
			true,
		);
	});

	await page
		.getByTestId("mobile-tab-bar")
		.getByRole("link", { name: "Projects" })
		.click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	const animations = await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		return eventStore.__portfolioRouteTransitionAnimations ?? [];
	});
	expect(animations).toEqual([]);
});

test.describe("navigation and responsive behavior", () => {
	test("mobile bottom tabs stay in the thumb zone and navigate in both locales", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		for (const locale of [
			{
				route: "/en",
				navLabel: "Primary navigation",
				homeLabel: "Home",
				projectsLabel: "Projects",
				aboutLabel: "About",
			},
			{
				route: "/id",
				navLabel: "Navigasi utama",
				homeLabel: "Beranda",
				projectsLabel: "Proyek",
				aboutLabel: "Tentang",
			},
		]) {
			await page.goto(locale.route);
			const navigation = page.getByTestId("mobile-tab-bar");
			await expect(navigation).toBeVisible();
			await expect(navigation).toHaveAttribute("aria-label", locale.navLabel);
			await expect(
				navigation.getByRole("link", { name: locale.homeLabel }),
			).toHaveAttribute("aria-current", "page");
			await expect(
				navigation.getByRole("link", { name: locale.aboutLabel }),
			).toBeVisible();
			await expect(
				navigation.getByRole("link", { name: locale.projectsLabel }),
			).toBeVisible();
			await expect(navigation.locator("svg")).toHaveCount(3);
			expect(await navigation.getByRole("link").count()).toBeLessThanOrEqual(5);
			await expect(
				page.locator('button[aria-controls="mobile-navigation"]'),
			).toHaveCount(0);

			const box = await navigation.boundingBox();
			expect(box).not.toBeNull();
			expect(box!.width).toBeLessThanOrEqual(420);
			expect(box!.y + box!.height).toBeGreaterThan(800);
			expect(box!.y + box!.height).toBeLessThanOrEqual(844);

			await navigation
				.getByRole("link", { name: locale.projectsLabel })
				.click();
			await expect(page).toHaveURL(new RegExp(`${locale.route}/projects$`));
			await expect(
				navigation.getByRole("link", { name: locale.projectsLabel }),
			).toHaveAttribute("aria-current", "page");

			await page
				.getByRole("link", {
					name: "E-commerce Analytics Dashboard",
					exact: true,
				})
				.click();
			await expect(page).toHaveURL(
				new RegExp(`${locale.route}/projects/ecommerce-analytics-dashboard$`),
			);
			await expect(
				navigation.getByRole("link", { name: locale.projectsLabel }),
			).toHaveAttribute("aria-current", "page");
		}
	});

	test("mobile top utilities preserve language and theme controls", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/en/about");
		await expect(
			page.getByTestId("mobile-tab-bar").getByRole("link", { name: "About" }),
		).toHaveAttribute("aria-current", "page");

		const languageLink = page.getByRole("link", {
			name: "Switch language to ID",
		});
		await expect(languageLink).toBeVisible();
		await languageLink.click();
		await expect(page).toHaveURL(/\/id\/about$/);

		const themeToggle = page.getByRole("button", {
			name: /(?:Switch to (?:light|dark) mode|Ubah ke mode (?:terang|gelap))/,
		});
		await expect(themeToggle).toBeVisible();
		const initialLabel = await themeToggle.getAttribute("aria-label");
		await themeToggle.click();
		await expect(themeToggle).not.toHaveAttribute(
			"aria-label",
			initialLabel ?? "",
		);
	});

	test("desktop navigation is a floating glass pill and compacts after scrolling", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("/en");

		const pill = page.getByTestId("desktop-floating-navigation");
		await expect(pill).toBeVisible();
		await expect(page.getByTestId("mobile-tab-bar")).toBeHidden();
		await expect(pill).toHaveAttribute("data-compact", "false");

		const expandedBox = await pill.boundingBox();
		expect(expandedBox).not.toBeNull();
		await page.evaluate(() =>
			window.scrollTo(0, document.documentElement.scrollHeight),
		);
		await expect(pill).toHaveAttribute("data-compact", "true");

		await expect
			.poll(async () => (await pill.boundingBox())?.height ?? 0)
			.toBeLessThan(expandedBox!.height);
		const box = await pill.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.y).toBeGreaterThanOrEqual(0);
		await expect(
			pill.getByRole("navigation", { name: "Primary navigation" }),
		).toBeVisible();

		await page.setViewportSize({ width: 768, height: 900 });
		await page.goto("/en");
		await expect(pill).toBeVisible();
		const tabletBox = await pill.boundingBox();
		expect(tabletBox).not.toBeNull();
		expect(tabletBox!.x).toBeGreaterThanOrEqual(0);
		expect(tabletBox!.x + tabletBox!.width).toBeLessThanOrEqual(768);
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
		const widths = [320, 360, 390, 768, 1024, 1280, 1440];

		// Reuse one document per route; viewport changes still exercise breakpoints.
		for (const route of responsiveRoutes) {
			await page.goto(route, { waitUntil: "domcontentloaded" });
			await expect(page.locator("main")).toBeVisible();
			await page.evaluate(async () => {
				await document.fonts.ready;
			});

			for (const width of widths) {
				await page.setViewportSize({ width, height: 900 });
				const dimensions = await page.evaluate(() => ({
					viewport: document.documentElement.clientWidth,
					content: document.documentElement.scrollWidth,
				}));

				let overflowingElements: string[] = [];
				if (dimensions.content > dimensions.viewport) {
					overflowingElements = await page.evaluate(() =>
						Array.from(document.querySelectorAll<HTMLElement>("body *"))
							.filter((element) => {
								const rect = element.getBoundingClientRect();
								return (
									rect.width > 0 &&
									rect.right > document.documentElement.clientWidth + 1
								);
							})
							.slice(0, 8)
							.map((element) => {
								const className =
									typeof element.className === "string"
										? element.className.trim().split(/\s+/).join(".")
										: "";
								return `${element.tagName.toLowerCase()}${
									className ? `.${className}` : ""
								}`;
							}),
					);
				}

				expect(
					dimensions.content,
					`Horizontal overflow on ${route} at ${width}px. ` +
						`Offending elements: ${overflowingElements.join(", ")}`,
				).toBeLessThanOrEqual(dimensions.viewport);
			}
		}
	});

	test("keeps mobile and desktop navigation controls within 44px interaction targets", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 720 });
		await page.emulateMedia({ colorScheme: "light" });
		await page.goto("/en");

		const languageLink = page.getByRole("link", {
			name: "Switch language to ID",
		});
		const themeToggle = page.getByRole("button", {
			name: "Switch to dark mode",
		});
		for (const control of [languageLink, themeToggle]) {
			const bounds = await control.boundingBox();
			expect(bounds).not.toBeNull();
			expect(bounds!.width).toBeGreaterThanOrEqual(44);
			expect(bounds!.height).toBeGreaterThanOrEqual(44);
		}

		const mobileLinks = page.getByTestId("mobile-tab-bar").getByRole("link");
		for (let index = 0; index < (await mobileLinks.count()); index += 1) {
			const bounds = await mobileLinks.nth(index).boundingBox();
			expect(bounds).not.toBeNull();
			expect(bounds!.width).toBeGreaterThanOrEqual(44);
			expect(bounds!.height).toBeGreaterThanOrEqual(44);
		}

		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto("/en");
		const desktopLinks = page
			.getByTestId("desktop-floating-navigation")
			.getByRole("navigation")
			.getByRole("link");
		for (let index = 0; index < (await desktopLinks.count()); index += 1) {
			const bounds = await desktopLinks.nth(index).boundingBox();
			expect(bounds).not.toBeNull();
			expect(bounds!.height).toBeGreaterThanOrEqual(44);
		}
	});

	test("reflows localized pages at 200% text scaling without horizontal scrolling", async ({
		page,
	}) => {
		test.setTimeout(45_000);
		const routes = [
			"/en",
			"/id",
			"/en/projects",
			"/id/projects",
			projectDetailPath,
			"/id/projects/ecommerce-analytics-dashboard",
			cooknifyDetailPath,
			"/id/about",
		];
		const widths = [320, 390, 640];

		for (const route of routes) {
			await page.goto(route, { waitUntil: "domcontentloaded" });
			await expect(page.locator("main")).toBeVisible();
			await page.evaluate(async () => {
				await document.fonts.ready;
				document.documentElement.style.fontSize = "200%";
			});

			for (const width of widths) {
				await page.setViewportSize({ width, height: 900 });
				const dimensions = await page.evaluate(() => ({
					viewport: document.documentElement.clientWidth,
					content: document.documentElement.scrollWidth,
				}));

				let overflowingElements: string[] = [];
				if (dimensions.content > dimensions.viewport) {
					overflowingElements = await page.evaluate(() =>
						Array.from(document.querySelectorAll<HTMLElement>("body *"))
							.filter((element) => {
								const rect = element.getBoundingClientRect();
								return (
									rect.width > 0 &&
									rect.right > document.documentElement.clientWidth + 1
								);
							})
							.slice(0, 8)
							.map((element) => {
								const className =
									typeof element.className === "string"
										? element.className.trim().split(/\s+/).join(".")
										: "";
								return `${element.tagName.toLowerCase()}${
									className ? `.${className}` : ""
								}`;
							}),
					);
				}

				expect(
					dimensions.content,
					`200% text scaling overflow on ${route} at ${width}px. ` +
						`Offending elements: ${overflowingElements.join(", ")}`,
				).toBeLessThanOrEqual(dimensions.viewport);
			}
		}
	});

	test("keeps the compact navigation and content usable in mobile landscape", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 844, height: 390 });
		await page.goto("/en/projects/ecommerce-analytics-dashboard");
		const navigation = page.getByTestId("desktop-floating-navigation");
		await expect(navigation).toBeVisible();
		const bounds = await navigation.boundingBox();
		expect(bounds).not.toBeNull();
		expect(bounds!.y).toBeGreaterThanOrEqual(0);
		expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(844);
		await expect(
			page.getByRole("heading", {
				name: "E-commerce Analytics Dashboard",
				level: 1,
			}),
		).toBeVisible();
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - window.innerWidth,
			),
		).toBeLessThanOrEqual(1);
	});

	test("disables navigation entrance and interaction motion when reduced motion is requested", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/en");

		const navigationMotion = await page
			.getByTestId("desktop-floating-navigation")
			.evaluate((element) => ({
				animationName: getComputedStyle(element.closest(".desktop-nav-shell")!)
					.animationName,
				transitionDuration: getComputedStyle(element).transitionDuration,
			}));
		expect(navigationMotion.animationName).toBe("none");
		expect(navigationMotion.transitionDuration).toBe("0s");

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/en");
		const tabBarAnimation = await page
			.getByTestId("mobile-tab-bar")
			.evaluate((element) => getComputedStyle(element).animationName);
		expect(tabBarAnimation).toBe("none");
	});

	test("keeps the static hero illustration when reduced motion is requested", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/en");
		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		expect(await page.locator(".hero-scene-host canvas").count()).toBe(0);
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"static",
		);
	});

	test("keeps the static hero illustration when IntersectionObserver is unavailable", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.addInitScript(() => {
			Object.defineProperty(window, "IntersectionObserver", {
				configurable: true,
				value: undefined,
			});
		});
		await page.goto("/en");
		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"static",
		);
		await expect(page.locator(".hero-scene-host canvas")).toHaveCount(0);
	});

	test("does not use navigator.onLine as a gate for the local hero scene", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.addInitScript(() => {
			Object.defineProperty(navigator, "onLine", {
				configurable: true,
				value: false,
			});
		});
		await page.goto("/en");
		await expect(page.locator(".hero-visual")).not.toHaveAttribute(
			"data-scene-state",
			"static",
			{ timeout: 10_000 },
		);
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			/^(ready|fallback)$/,
		);
	});

	test("keeps the static hero fallback when IntersectionObserver construction throws", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.addInitScript(() => {
			Object.defineProperty(window, "IntersectionObserver", {
				configurable: true,
				value: class {
					constructor() {
						throw new Error("observer initialization failed");
					}
				},
			});
		});
		await page.goto("/en");
		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"static",
		);
		await expect(page.locator(".hero-scene-host canvas")).toHaveCount(0);
	});

	test("reports the WebGL fallback state when WebGL is unavailable", async ({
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
			await expect(page.locator(".hero-scene-host canvas")).toHaveCount(0);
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

test.describe("automated accessibility audit", () => {
	const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
	const routes = [...localisedRoutes, "/this-route-does-not-exist"];

	for (const route of routes) {
		test(`has no WCAG 2.1 A/AA violations on ${route}`, async ({ page }) => {
			test.setTimeout(45_000);
			await page.goto(route, { waitUntil: "domcontentloaded" });
			if (route === "/this-route-does-not-exist") {
				await expect(
					page.getByRole("heading", { name: "Page not found" }),
				).toBeVisible();
			} else {
				await expect(page.locator("main")).toBeVisible();
			}
			await page.evaluate(() => {
				for (const element of document.querySelectorAll<HTMLElement>(
					"[data-reveal]",
				)) {
					element.dataset.revealed = "true";
					element.style.transition = "none";
				}
			});

			const results = await new AxeBuilder({ page }).withTags(tags).analyze();
			expect(results.violations, `WCAG violations on ${route}`).toEqual([]);
		});
	}

	for (const route of ["/en", "/id"]) {
		test(`has no WCAG 2.1 A/AA violations with mobile navigation on ${route}`, async ({
			page,
		}) => {
			test.setTimeout(45_000);
			await page.setViewportSize({ width: 390, height: 844 });
			await page.goto(route, { waitUntil: "domcontentloaded" });
			await expect(page.getByTestId("mobile-tab-bar")).toBeVisible();
			await page.evaluate(() => {
				for (const element of document.querySelectorAll<HTMLElement>(
					"[data-reveal]",
				)) {
					element.dataset.revealed = "true";
					element.style.transition = "none";
				}
			});

			const results = await new AxeBuilder({ page }).withTags(tags).analyze();
			expect(
				results.violations,
				`WCAG violations on ${route} at mobile width`,
			).toEqual([]);
		});
	}
});

test.describe("editorial project presentation", () => {
	test("shows localized project diagrams with explicit provenance labels", async ({
		page,
	}) => {
		for (const localized of [
			{
				route: "/en/projects",
				caption: "Explanatory diagram",
				count: "2 case studies shown",
			},
			{
				route: "/id/projects",
				caption: "Diagram penjelas",
				count: "2 studi kasus ditampilkan",
			},
		]) {
			await page.goto(localized.route);
			await expect(page.locator(".project-card")).toHaveCount(2);
			await expect(
				page.locator(".project-card__caption").filter({
					hasText: localized.caption,
				}),
			).toHaveCount(2);
			await expect(page.locator(".projects-page__index")).toHaveAttribute(
				"aria-label",
				localized.count,
			);
		}
	});

	test("loads the project cover and explanatory diagram assets", async ({
		page,
	}) => {
		for (const route of [projectDetailPath, cooknifyDetailPath]) {
			await page.goto(route);
			const images = page.locator(
				".case-study__cover-image, .case-study__prose img",
			);
			await expect(images).toHaveCount(2);

			for (let index = 0; index < (await images.count()); index += 1) {
				const image = images.nth(index);
				await image.scrollIntoViewIfNeeded();
				await expect(image).toHaveAttribute("alt", /\S/);
				await expect
					.poll(() =>
						image.evaluate(
							(element) => (element as HTMLImageElement).naturalWidth,
						),
					)
					.toBeGreaterThan(0);
			}
		}
	});

	test("renders project context, contribution, stack, and related case study", async ({
		page,
	}) => {
		await page.goto(projectDetailPath);

		await expect(
			page.getByRole("complementary", { name: "Project details" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "The question behind the prototype" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "How the data moves" }),
		).toBeVisible();
		await expect(page.getByText("React", { exact: true })).toBeVisible();
		await expect(
			page.getByRole("link", { name: "Read the next case study" }),
		).toHaveAttribute("href", "/en/projects/cooknify");
	});

	test("offers a direct GitHub contact path without inventing an email address", async ({
		page,
	}) => {
		await page.goto("/en");

		const contact = page.getByRole("region", {
			name: "Have an idea or want to discuss a project?",
		});
		await expect(contact).toBeVisible();
		const githubLink = contact.getByRole("link", {
			name: "Find me on GitHub",
		});
		await expect(githubLink).toHaveAttribute(
			"href",
			"https://github.com/wahyukmr",
		);
		await expect(githubLink).toHaveAttribute("target", "_blank");
		await expect(githubLink).toHaveAttribute("rel", /noopener/);
		await expect(githubLink).toHaveAttribute("rel", /noreferrer/);
		await expect(
			contact.getByRole("link", { name: "Explore projects" }),
		).toHaveAttribute("href", "/en/projects");
	});

	test("keeps the revised project layout usable on a narrow viewport", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(cooknifyDetailPath);

		await expect(
			page.getByRole("heading", {
				name: "CookNify — Restaurant Catalog Web Application",
				level: 1,
			}),
		).toBeVisible();
		await expect(
			page.getByRole("complementary", { name: "Project details" }),
		).toBeVisible();
		await expect
			.poll(() =>
				page.evaluate(
					() => document.documentElement.scrollWidth - window.innerWidth,
				),
			)
			.toBeLessThanOrEqual(1);
	});
});

test.describe("accessibility preference modes", () => {
	test("keeps keyboard focus visible in forced-colors mode", async ({
		page,
	}) => {
		await page.emulateMedia({ forcedColors: "active" });
		await page.goto("/en");
		await page.keyboard.press("Tab");

		const skipLink = page.locator('a[href="#main-content"]');
		await expect(skipLink).toBeFocused();
		const focusStyle = await skipLink.evaluate((element) => {
			const style = getComputedStyle(element);
			return {
				outlineStyle: style.outlineStyle,
				outlineWidth: Number.parseFloat(style.outlineWidth),
			};
		});

		expect(focusStyle.outlineStyle).not.toBe("none");
		expect(focusStyle.outlineWidth).toBeGreaterThanOrEqual(2);
	});
});
