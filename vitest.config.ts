import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["tests/**/*.test.ts"],
		exclude: ["tests/e2e/**", "node_modules/**", "build/**"],
		environment: "node",
		clearMocks: true,
		restoreMocks: true,
		unstubGlobals: true,
		testTimeout: 10_000,
		hookTimeout: 10_000,
		globals: true,
		coverage: {
			provider: "v8",
			include: [
				"app/lib/project-content.ts",
				"app/lib/seo.ts",
				"app/lib/site-config.ts",
				"scripts/content/project-content-generator.mjs",
				"scripts/content/project-content-vite-plugin.mjs",
				"scripts/html-attributes.mjs",
			],
			reporter: ["text", "html", "lcov"],
			reportsDirectory: "coverage/unit",
		},
	},
});
