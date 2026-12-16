import type { Plugin } from "vite";

export interface ProjectContentWatcherOptions {
	root?: string;
	contentRoot?: string;
	debounceMs?: number;
}

export function projectContentWatcherPlugin(
	options?: ProjectContentWatcherOptions,
): Plugin;

export function isRelevantProjectContentEvent(
	event: string,
	changedPath: string,
	contentRoot: string,
): boolean;
