/**
 * Home-page evidence mapping. Copy and presentation remain in the route, while
 * the relationship between a capability and its supporting case study belongs
 * to the Home feature read model.
 */
export const HOME_CAPABILITY_ITEMS = [
	{ key: "interfaces", projectSlug: "cooknify" },
	{ key: "data", projectSlug: "ecommerce-analytics-dashboard" },
	{ key: "browser", projectSlug: "ecommerce-analytics-dashboard" },
	{ key: "quality", projectSlug: "ecommerce-analytics-dashboard" },
] as const;

export type HomeCapabilityKey = (typeof HOME_CAPABILITY_ITEMS)[number]["key"];
