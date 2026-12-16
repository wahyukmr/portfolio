import { createReadStream, existsSync, realpathSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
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

function isInsideRoot(candidatePath) {
	const relativePath = path.relative(OUTPUT_ROOT, candidatePath);
	return (
		relativePath === "" ||
		(relativePath !== ".." &&
			!relativePath.startsWith(`..${path.sep}`) &&
			!path.isAbsolute(relativePath))
	);
}

function resolveRequestFile(pathname) {
	let decodedPath;
	try {
		decodedPath = decodeURIComponent(pathname);
	} catch {
		return { status: 400 };
	}
	if (decodedPath.includes("\\")) return { status: 400 };

	const requestedPath = path.resolve(OUTPUT_ROOT, `.${decodedPath}`);
	if (!isInsideRoot(requestedPath)) return { status: 400 };

	let candidatePath = requestedPath;
	if (existsSync(candidatePath) && statSync(candidatePath).isDirectory()) {
		candidatePath = path.join(candidatePath, "index.html");
	}

	if (existsSync(candidatePath) && statSync(candidatePath).isFile()) {
		const resolvedPath = realpathSync(candidatePath);
		if (!isInsideRoot(resolvedPath)) return { status: 400 };
		return { filePath: resolvedPath, status: 200 };
	}

	const notFoundPath = path.join(OUTPUT_ROOT, "404.html");
	if (!existsSync(notFoundPath)) return { status: 404 };
	return { filePath: notFoundPath, status: 404 };
}

if (!existsSync(path.join(OUTPUT_ROOT, "index.html"))) {
	throw new Error(
		`Static build output is missing at ${OUTPUT_ROOT}. ` +
			"Run npm run build before browser tests.",
	);
}

const server = createServer((request, response) => {
	if (request.method !== "GET" && request.method !== "HEAD") {
		response.writeHead(405, {
			Allow: "GET, HEAD",
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
		});
		response.end();
		return;
	}

	const requestUrl = new URL(request.url ?? "/", `http://${HOST}:${PORT}`);
	const resolved = resolveRequestFile(requestUrl.pathname);
	if (!resolved.filePath) {
		response.writeHead(resolved.status, {
			"Cache-Control": "no-store",
			"Content-Type": "text/plain; charset=utf-8",
			"X-Content-Type-Options": "nosniff",
		});
		response.end(resolved.status === 400 ? "Bad Request" : "Not Found");
		return;
	}

	const fileStats = statSync(resolved.filePath);
	const extension = path.extname(resolved.filePath).toLowerCase();
	response.writeHead(resolved.status, {
		"Cache-Control": "no-store",
		"Content-Length": fileStats.size,
		"Content-Type": MIME_TYPES.get(extension) ?? "application/octet-stream",
		"X-Content-Type-Options": "nosniff",
	});

	if (request.method === "HEAD") {
		response.end();
		return;
	}

	const stream = createReadStream(resolved.filePath);
	stream.on("error", () => {
		if (!response.headersSent) response.writeHead(500);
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
