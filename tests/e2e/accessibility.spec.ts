import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { localisedRoutes } from "./support/routes";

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
