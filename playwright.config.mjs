import { defineConfig, devices } from "@playwright/test";

const host = "127.0.0.1";
const port = Number(process.env.PLAYWRIGHT_PORT ?? 4173);
const baseURL = `http://${host}:${port}`;
const isCI = ["true", "1"].includes((process.env.CI ?? "").toLowerCase());

export default defineConfig({
	testDir: "./tests/e2e",
	fullyParallel: true,
	forbidOnly: isCI,
	failOnFlakyTests: isCI,
	retries: isCI ? 2 : 0,
	workers: isCI || process.platform === "win32" ? 1 : 2,
	reporter: isCI
		? [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]]
		: "list",
	outputDir: "test-results",
	timeout: 30_000,
	expect: {
		timeout: 8_000,
	},
	use: {
		baseURL,
		screenshot: "only-on-failure",
		trace: isCI ? "on-first-retry" : "retain-on-failure",
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
	],
	webServer: {
		command: "npm run preview",
		url: `${baseURL}/en`,
		// Always test the freshly built static output, not an arbitrary dev server.
		env: { HOST: host, PORT: String(port) },
		reuseExistingServer: false,
		timeout: 30_000,
	},
});
