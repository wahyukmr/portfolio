import { expect, test } from "@playwright/test";

test.describe("prerendered localized pages", () => {
	test("serves the English project listing and a project detail page", async ({
		page,
	}) => {
		const listingResponse = await page.goto("/en/projects");
		expect(listingResponse?.status()).toBe(200);
		await expect(
			page.getByRole("heading", { name: "Projects", exact: true }),
		).toBeVisible();

		const firstStudyCase = page.getByRole("link", {
			name: "E-commerce Analytics Dashboard",
			exact: true,
		});

		await expect(firstStudyCase).toBeVisible();

		await expect(firstStudyCase).toHaveAttribute(
			"href",
			"/en/projects/ecommerce-analytics-dashboard",
		);

		await firstStudyCase.click();

		expect(page.url()).toContain("/en/projects/ecommerce-analytics-dashboard");

		await expect(
			page.getByRole("heading", {
				name: "E-commerce Analytics Dashboard",
				level: 1,
			}),
		).toBeVisible();

		await expect(
			page.getByRole("heading", {
				name: "Context and Problem Hypothesis",
				level: 2,
			}),
		).toBeVisible();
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
});

test("language switch preserves the current route", async ({ page }) => {
	await page.goto("/en/projects");
	await page.getByRole("link", { name: "Switch language to ID" }).click();

	await expect(page).toHaveURL(/\/id\/projects$/);
	await expect(
		page.getByRole("heading", { name: "Proyek", exact: true }),
	).toBeVisible();
});

test("theme preference persists after reload", async ({ page }) => {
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

test("mobile navigation opens, closes with Escape, and restores focus", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/en");

	const menuButton = page.locator('button[aria-controls="mobile-navigation"]');
	await expect(menuButton).toHaveAttribute(
		"aria-label",
		"Open navigation menu",
	);
	await menuButton.click();
	await expect(menuButton).toHaveAttribute("aria-expanded", "true");

	const navigation = page.getByRole("navigation", {
		name: "Primary navigation",
	});
	await expect(navigation.getByRole("link", { name: "About" })).toBeVisible();

	await page.keyboard.press("Escape");
	await expect(menuButton).toHaveAttribute("aria-expanded", "false");
	await expect(menuButton).toBeFocused();
});

test("root language selector respects a stored language preference", async ({
	page,
}) => {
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

test("unknown paths return the static 404 response", async ({ page }) => {
	const response = await page.goto("/this-route-does-not-exist");

	expect(response?.status()).toBe(404);
	await expect(
		page.getByRole("heading", { name: "Page not found" }),
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: "Back to home" }),
	).toHaveAttribute("href", "/en");
});
