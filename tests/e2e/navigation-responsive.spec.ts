import { expect, test } from "@playwright/test";

import { cooknifyDetailPath, projectDetailPath } from "./support/routes";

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
		// This route/viewport matrix can exceed the default on software-rendered runners.
		test.setTimeout(60_000);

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

				if ((route === "/en" || route === "/id") && width <= 640) {
					const homeGrid = page.locator(".home-projects-grid");
					await expect(homeGrid).toBeVisible();
					const trackCount = await homeGrid.evaluate(
						(element) =>
							getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/)
								.length,
					);
					expect(
						trackCount,
						`Home project grid must collapse to one column at the ${width}px mobile breakpoint.`,
					).toBe(1);
				}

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

				if ((route === "/en" || route === "/id") && width <= 640) {
					const homeGrid = page.locator(".home-projects-grid");
					await expect(homeGrid).toBeVisible();
					const trackCount = await homeGrid.evaluate(
						(element) =>
							getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/)
								.length,
					);
					expect(
						trackCount,
						`Home project grid must collapse to one column at ${width}px with 200% text scaling.`,
					).toBe(1);
				}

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
			Object.defineProperty(document, "startViewTransition", {
				configurable: true,
				value: undefined,
			});
			Object.defineProperty(navigator, "onLine", {
				configurable: true,
				value: false,
			});
		});
		await page.goto("/en");
		await page.locator(".hero-visual").scrollIntoViewIfNeeded();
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
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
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
		await page.goto("/en", { waitUntil: "domcontentloaded" });
		await page.locator(".hero-visual").scrollIntoViewIfNeeded();
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"fallback",
			{ timeout: 10_000 },
		);
		await expect(page.locator(".hero-visual__fallback")).toBeVisible();
		await expect(page.locator(".hero-scene-host canvas")).toHaveCount(0);
	});
});
