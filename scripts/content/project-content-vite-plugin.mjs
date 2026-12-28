import path from "node:path";
import { fileURLToPath } from "node:url";

import { PROJECTS_COLLECTION } from "./collection-registry.mjs";
import { generateProjectContent } from "./project-content-generator.mjs";

const PROJECT_ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const RELEVANT_FILE_EXTENSIONS = new Set([
	".md",
	".png",
	".jpg",
	".jpeg",
	".webp",
	".avif",
]);
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif"]);
const WATCH_EVENTS = ["add", "change", "unlink", "addDir", "unlinkDir"];

export function isRelevantProjectContentEvent(event, changedPath, contentRoot) {
	if (!WATCH_EVENTS.includes(event)) return false;

	const absoluteRoot = path.resolve(contentRoot);
	const absoluteChangedPath = path.resolve(changedPath);
	const relativePath = path.relative(absoluteRoot, absoluteChangedPath);
	if (
		!relativePath ||
		relativePath === ".." ||
		relativePath.startsWith(`..${path.sep}`) ||
		path.isAbsolute(relativePath)
	) {
		return false;
	}

	if (relativePath.split(path.sep).some((segment) => segment.startsWith("."))) {
		return false;
	}
	if (event === "addDir" || event === "unlinkDir") return true;
	return RELEVANT_FILE_EXTENSIONS.has(path.extname(relativePath).toLowerCase());
}

/** Watch source content during Vite development and regenerate the module. */
export function projectContentWatcherPlugin({
	root = PROJECT_ROOT,
	contentRoot = path.join(root, PROJECTS_COLLECTION.sourceDirectory),
	debounceMs = 180,
} = {}) {
	let server;
	let debounceTimer;
	let closeServerListener;
	let serverListeningListener;
	let disposed = false;
	const pendingChanges = new Map();
	const watchedListeners = [];

	const cleanup = () => {
		disposed = true;
		if (debounceTimer) clearTimeout(debounceTimer);
		debounceTimer = undefined;
		pendingChanges.clear();
		if (server) {
			if (serverListeningListener) {
				server.httpServer?.off("listening", serverListeningListener);
				serverListeningListener = undefined;
			}
			for (const { eventName, listener } of watchedListeners) {
				server.watcher.off(eventName, listener);
			}
			if (closeServerListener) {
				server.httpServer?.off("close", closeServerListener);
				closeServerListener = undefined;
			}
		}
		watchedListeners.length = 0;
	};

	const regenerate = (eventName, changedPath) => {
		if (!isRelevantProjectContentEvent(eventName, changedPath, contentRoot)) {
			return;
		}

		pendingChanges.set(changedPath, eventName);
		if (debounceTimer) clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => {
			debounceTimer = undefined;
			if (disposed || !server) return;

			const changes = [...pendingChanges.entries()];
			pendingChanges.clear();

			try {
				const result = generateProjectContent({ root });
				const changedImage = changes.some(([changedPath]) =>
					IMAGE_EXTENSIONS.has(path.extname(changedPath).toLowerCase()),
				);
				if (!result.changed && !changedImage) return;

				const relativeChangedPaths = changes
					.map(([changedPath]) => path.relative(root, changedPath))
					.join(", ");
				const action = result.changed
					? `Regenerated ${result.projectCount} localized entries`
					: "Reloading changed project asset";
				server.config.logger.info(
					`[project-content] ${action} after ${relativeChangedPaths} changed.`,
				);
				server.ws.send({ type: "full-reload" });
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				server.config.logger.error(
					"[project-content] Regeneration failed. " +
						`The last valid generated module was kept.\n${message}`,
				);
			}
		}, debounceMs);
	};

	return {
		name: "portfolio-project-content-watcher",
		apply: "serve",
		configureServer(viteServer) {
			server = viteServer;

			for (const eventName of WATCH_EVENTS) {
				// Chokidar emits the changed path as the first callback argument.
				const listener = (changedPath) => regenerate(eventName, changedPath);
				server.watcher.on(eventName, listener);
				watchedListeners.push({ eventName, listener });
			}

			server.config.logger.info(
				"[project-content] Watching Markdown files and project " +
					"cover assets. Changes are regenerated automatically.",
			);

			const startWatching = () => {
				serverListeningListener = undefined;
				if (!disposed) server.watcher.add(contentRoot);
			};
			if (server.httpServer && !server.httpServer.listening) {
				serverListeningListener = startWatching;
				server.httpServer.once("listening", startWatching);
			} else {
				startWatching();
			}

			closeServerListener = cleanup;
			server.httpServer?.once("close", closeServerListener);
		},
		closeWatcher: cleanup,
	};
}
