import { expect, test } from "@playwright/test";

import { playwrightBaseURL } from "./support/routes";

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
			reducedMotion: "reduce",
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
			reducedMotion: "reduce",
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
			reducedMotion: "reduce",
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
