import { existsSync, realpathSync, statSync } from "node:fs";
import path from "node:path";

function isInsideRoot(root, candidate) {
	const relativePath = path.relative(root, candidate);
	return (
		relativePath === "" ||
		(relativePath !== ".." &&
			!relativePath.startsWith(`..${path.sep}`) &&
			!path.isAbsolute(relativePath))
	);
}

/**
 * Resolve a URL pathname to a file beneath the static output directory.
 * Symlinks are resolved before serving so a published link cannot escape the
 * output root. The returned status is the HTTP status to use for the response.
 */
export function resolveStaticRequest(outputRoot, pathname) {
	const root = realpathSync(path.resolve(outputRoot));
	let decodedPath;

	try {
		decodedPath = decodeURIComponent(pathname);
	} catch {
		return { status: 400 };
	}

	if (
		!decodedPath.startsWith("/") ||
		decodedPath.includes("\\") ||
		decodedPath.includes("\0")
	) {
		return { status: 400 };
	}

	const requestedPath = path.resolve(root, `.${decodedPath}`);
	if (!isInsideRoot(root, requestedPath)) return { status: 400 };

	let candidatePath = requestedPath;
	if (existsSync(candidatePath) && statSync(candidatePath).isDirectory()) {
		candidatePath = path.join(candidatePath, "index.html");
	}

	if (existsSync(candidatePath) && statSync(candidatePath).isFile()) {
		const resolvedPath = realpathSync(candidatePath);
		if (!isInsideRoot(root, resolvedPath)) return { status: 400 };
		return { filePath: resolvedPath, status: 200 };
	}

	const notFoundPath = path.join(root, "404.html");
	if (!existsSync(notFoundPath)) return { status: 404 };
	return { filePath: notFoundPath, status: 404 };
}
