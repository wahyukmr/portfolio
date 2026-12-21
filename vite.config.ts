import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";

import { resolveSiteUrl } from "./app/lib/site-config.ts";
import { projectContentWatcherPlugin } from "./scripts/content/project-content-vite-plugin.mjs";

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), "VITE_");
	const isNetlifyBuild = process.env.NETLIFY === "true";
	const siteUrl = resolveSiteUrl({
		isNetlifyBuild,
		netlifyUrl: process.env.URL,
		localUrl: env.VITE_SITE_URL,
	});

	return {
		build: {
			manifest: true,
		},
		define: {
			__SITE_URL__: JSON.stringify(siteUrl),
		},
		resolve: {
			tsconfigPaths: true,
		},
		plugins: [
			tailwindcss(),
			projectContentWatcherPlugin(),
			reactRouter(),
			ViteImageOptimizer({
				png: { quality: 80 },
				jpeg: { quality: 80 },
				jpg: { quality: 80 },
				webp: { quality: 80 },
				avif: { quality: 75 },
			}),
		],
	};
});
