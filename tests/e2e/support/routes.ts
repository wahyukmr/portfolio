export const projectDetailPath = "/en/projects/ecommerce-analytics-dashboard";
export const cooknifyDetailPath = "/en/projects/cooknify";

export const playwrightBaseURL = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? 4173}`;

export const localisedRoutes = [
	"/en",
	"/en/about",
	"/en/projects",
	"/id",
	"/id/about",
	"/id/projects",
	projectDetailPath,
	"/id/projects/ecommerce-analytics-dashboard",
	cooknifyDetailPath,
	"/id/projects/cooknify",
];
