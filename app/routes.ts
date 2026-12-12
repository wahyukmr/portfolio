import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
	index("routes/redirect-home.tsx"),
	route(":lang", "routes/lang-layout.tsx", [
		index("routes/home.tsx"),
		route("about", "routes/about.tsx"),
		route("projects", "routes/projects.tsx"),
		route("projects/:slug", "routes/project-detail.tsx"),
		route("contact", "routes/contact.tsx"),
		route("*", "routes/not-found.tsx", { id: "lang-not-found" }),
	]),
	route("*", "routes/not-found.tsx", { id: "root-not-found" }),
] satisfies RouteConfig;
