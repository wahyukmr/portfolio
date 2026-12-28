import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["tests/**/*.test.ts"],
		environment: "node",
		clearMocks: true,
		restoreMocks: true,
		unstubGlobals: true,
		testTimeout: 10_000,
		hookTimeout: 10_000,
		coverage: {
			provider: "v8",
			include: [
				"app/lib/content/markdown.ts",
				"app/features/projects/content/project-content.ts",
				"app/lib/seo.ts",
				"app/lib/site-config.ts",
				"app/components/three/scene-layout.ts",
				"app/components/three/scene-policy.ts",
				"scripts/content/collection-discovery.mjs",
				"scripts/content/prerender-routes.mjs",
				"scripts/content/project-content-generator.mjs",
				"scripts/content/project-content-vite-plugin.mjs",
				"scripts/lib/deployment-validation.mjs",
				"scripts/lib/glb-budget.mjs",
				"scripts/lib/html-attributes.mjs",
				"scripts/lib/performance-budget.mjs",
				"scripts/lib/static-server.mjs",
				"scripts/lib/toolchain.mjs",
			],
			reporter: ["text", "html", "lcov"],
			reportsDirectory: "coverage/unit",
			reportOnFailure: true,
		},
	},
});
