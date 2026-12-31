import type { Page } from "@playwright/test";

const TEST_STYLESHEET_PATH = "/__playwright__/view-transition-test.css";

/**
 * Serve test-only CSS from the page's own origin so production-equivalent
 * `style-src-elem 'self'` remains enabled without allowing inline styles.
 */
export async function installCspTestStylesheet(
	page: Page,
	cssText: string,
): Promise<void> {
	const stylesheetUrl = new URL(TEST_STYLESHEET_PATH, page.url()).toString();

	await page.route(stylesheetUrl, async (route) => {
		await route.fulfill({
			status: 200,
			contentType: "text/css; charset=utf-8",
			headers: {
				"cache-control": "no-store",
				"x-content-type-options": "nosniff",
			},
			body: cssText,
		});
	});

	await page.addStyleTag({ url: stylesheetUrl });
}
