import type { Browser } from "@playwright/test";

/**
 * Three.js r163+ WebGLRenderer requires WebGL 2. Probe in a separate browser
 * context before the app mounts, then close that context to release the test
 * renderer. This distinguishes an unsupported test environment from an
 * application renderer failure, which must fail the E2E assertion rather than
 * skip it.
 */
export async function supportsWebGL2(browser: Browser): Promise<boolean> {
	const context = await browser.newContext();
	try {
		const page = await context.newPage();
		return await page.evaluate(() => {
			try {
				const canvas = document.createElement("canvas");
				return canvas.getContext("webgl2") !== null;
			} catch {
				return false;
			}
		});
	} finally {
		await context.close();
	}
}
