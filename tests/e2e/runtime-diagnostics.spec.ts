import { expect, test } from "@playwright/test";

test("captures global errors and promise rejections without exposing visitor data", async ({
	page,
}) => {
	const diagnosticMessages: string[] = [];
	page.on("console", (message) => {
		const text = message.text();
		if (
			text.includes('"source":"window.error"') ||
			text.includes('"source":"window.unhandled-rejection"')
		) {
			diagnosticMessages.push(text);
		}
	});

	await page.goto("/en?runtimeProbe=private-query");
	await page.evaluate(() => {
		const error = new Error(
			"Failed https://example.test/?token=private-token visitor@example.test",
		);
		window.dispatchEvent(
			new ErrorEvent("error", { error, message: error.message }),
		);

		const rejection = new Event("unhandledrejection");
		Object.defineProperty(rejection, "reason", {
			value: new Error("Promise rejected with password=private-password"),
		});
		window.dispatchEvent(rejection);
	});

	await expect.poll(() => diagnosticMessages.length).toBe(2);

	const diagnosticOutput = diagnosticMessages.join("\n");
	expect(diagnosticOutput).toContain('"source":"window.error"');
	expect(diagnosticOutput).toContain('"source":"window.unhandled-rejection"');
	expect(diagnosticOutput).toContain('"route":"/en"');
	expect(diagnosticOutput).not.toContain("private-query");
	expect(diagnosticOutput).not.toContain("private-token");
	expect(diagnosticOutput).not.toContain("visitor@example.test");
	expect(diagnosticOutput).not.toContain("private-password");
});
