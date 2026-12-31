import {
	createReadStream,
	existsSync,
	readFileSync,
	realpathSync,
	statSync,
} from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseNetlifyHeadersFile } from "../lib/security-policy.mjs";
import { resolveStaticRequest } from "../lib/static-server.mjs";

const PROJECT_ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const OUTPUT_ROOT = path.resolve(
	process.env.STATIC_ROOT ?? path.join(PROJECT_ROOT, "build", "client"),
);
const HOST = process.env.HOST ?? "127.0.0.1";
const PORT = Number(process.env.PORT ?? 4173);

const MIME_TYPES = new Map([
	[".avif", "image/avif"],
	[".css", "text/css; charset=utf-8"],
	[".gif", "image/gif"],
	[".html", "text/html; charset=utf-8"],
	[".ico", "image/x-icon"],
	[".jpeg", "image/jpeg"],
	[".jpg", "image/jpeg"],
	[".js", "text/javascript; charset=utf-8"],
	[".json", "application/json; charset=utf-8"],
	[".map", "application/json; charset=utf-8"],
	[".md", "text/markdown; charset=utf-8"],
	[".png", "image/png"],
	[".svg", "image/svg+xml"],
	[".txt", "text/plain; charset=utf-8"],
	[".webmanifest", "application/manifest+json"],
	[".webp", "image/webp"],
	[".woff", "font/woff"],
	[".woff2", "font/woff2"],
	[".xml", "application/xml; charset=utf-8"],
]);

if (!existsSync(path.join(OUTPUT_ROOT, "index.html"))) {
	throw new Error(
		`Static build output is missing at ${OUTPUT_ROOT}. ` +
			"Run npm run build before browser tests.",
	);
}

const headersPath = path.join(OUTPUT_ROOT, "_headers");
if (!existsSync(headersPath)) {
	throw new Error(
		`Generated Netlify security headers are missing at ${headersPath}. ` +
			"Run npm run build before browser tests.",
	);
}

const internalHeadersFilePath = realpathSync(headersPath);
const headerRules = parseNetlifyHeadersFile(readFileSync(headersPath, "utf8"));
const fallbackHeaders = headerRules.get("/*");
const notFoundHeaders = headerRules.get("/404.html");
if (!fallbackHeaders?.["content-security-policy"]) {
	throw new Error(
		`Generated ${headersPath} does not define a global Content-Security-Policy fallback.`,
	);
}
if (
	!notFoundHeaders?.["content-security-policy"] ||
	notFoundHeaders["content-security-policy"] !==
		fallbackHeaders["content-security-policy"]
) {
	throw new Error(
		`Generated ${headersPath} must use the 404 document CSP for its unknown-route fallback.`,
	);
}
if ([...headerRules.keys()].at(-1) !== "/*") {
	throw new Error(
		`Generated ${headersPath} must place its global catch-all rule last.`,
	);
}

function getHeadersForPath(pathname) {
	return headerRules.get(pathname) ?? fallbackHeaders;
}

function sendText(
	request,
	response,
	status,
	headers,
	message,
	extraHeaders = {},
) {
	const body = Buffer.from(message, "utf8");
	const normalizedHeaders = { ...headers };
	delete normalizedHeaders["cache-control"];
	response.writeHead(status, {
		...normalizedHeaders,
		...extraHeaders,
		"Cache-Control": "no-store",
		"Content-Length": body.length,
		"Content-Type": "text/plain; charset=utf-8",
	});
	response.end(request.method === "HEAD" ? undefined : body);
}

const server = createServer((request, response) => {
	const requestUrl = new URL(request.url ?? "/", `http://${HOST}:${PORT}`);
	const routeHeaders = getHeadersForPath(requestUrl.pathname);

	if (request.method !== "GET" && request.method !== "HEAD") {
		sendText(request, response, 405, routeHeaders, "Method Not Allowed", {
			Allow: "GET, HEAD",
		});
		return;
	}

	if (requestUrl.pathname === "/_headers") {
		sendText(request, response, 404, fallbackHeaders, "Not Found");
		return;
	}

	// Netlify redirects the private React Router fallback to the real custom
	// 404 document. Mirror that behavior locally; never expose its own HTML.
	const isInternalFallback = requestUrl.pathname === "/__spa-fallback.html";
	const resolved = isInternalFallback
		? {
				filePath: path.join(OUTPUT_ROOT, "404.html"),
				status: 404,
			}
		: resolveStaticRequest(OUTPUT_ROOT, requestUrl.pathname);

	if (resolved.filePath && resolved.filePath === internalHeadersFilePath) {
		sendText(request, response, 404, fallbackHeaders, "Not Found");
		return;
	}

	if (!resolved.filePath) {
		const errorHeaders = fallbackHeaders;
		sendText(
			request,
			response,
			resolved.status,
			errorHeaders,
			resolved.status === 400 ? "Bad Request" : "Not Found",
		);
		return;
	}

	const fileStats = statSync(resolved.filePath);
	const extension = path.extname(resolved.filePath).toLowerCase();
	const isNotFound =
		resolved.status === 404 || requestUrl.pathname === "/404.html";
	const responseSecurityHeaders = getHeadersForPath(requestUrl.pathname);
	const normalizedSecurityHeaders = { ...responseSecurityHeaders };
	delete normalizedSecurityHeaders["cache-control"];
	const responseHeaders = {
		...normalizedSecurityHeaders,
		"Cache-Control": isNotFound
			? (responseSecurityHeaders["cache-control"] ?? "no-cache")
			: "no-store",
		"Content-Length": fileStats.size,
		"Content-Type": MIME_TYPES.get(extension) ?? "application/octet-stream",
	};
	response.writeHead(resolved.status, responseHeaders);

	if (request.method === "HEAD") {
		response.end();
		return;
	}

	const stream = createReadStream(resolved.filePath);
	stream.on("error", () => {
		if (!response.headersSent) {
			response.writeHead(500, fallbackHeaders);
		}
		response.end();
	});
	stream.pipe(response);
});

server.listen(PORT, HOST, () => {
	console.log(`Serving ${OUTPUT_ROOT} at http://${HOST}:${PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
	process.once(signal, () => {
		server.close(() => process.exit(0));
	});
}
