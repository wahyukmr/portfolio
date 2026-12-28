import { expect, test } from "@playwright/test";

import { playwrightBaseURL } from "./support/routes";
import { supportsWebGL2 } from "./support/webgl";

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
				/^(ready|fallback)$/,
				{ timeout: 15_000 },
			);
		} finally {
			await context.close();
		}
	});

	test("retains one ready WebGL canvas across Home and Projects navigation", async ({
		browser,
		page,
	}) => {
		if (!(await supportsWebGL2(browser))) {
			test.skip(true, "The Playwright browser does not provide WebGL 2.");
		}

		await page.addInitScript(() => {
			Object.defineProperty(document, "startViewTransition", {
				configurable: true,
				value: undefined,
			});
		});
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.goto("/en", {
			waitUntil: "domcontentloaded",
		});
		await page.locator(".hero-visual").scrollIntoViewIfNeeded();
		await expect(page.locator(".hero-visual")).toHaveAttribute(
			"data-scene-state",
			"ready",
			{ timeout: 15_000 },
		);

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
