export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ThemeStore {
	initialize: () => void;
	dispose: () => void;
	subscribe: (listener: () => void) => () => void;
	getSnapshot: () => ResolvedTheme | null;
	getServerSnapshot: () => null;
	setPreference: (preference: ThemePreference) => void;
}

const STORAGE_KEY = "theme";
const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

function isThemePreference(value: string | null): value is ThemePreference {
	return value === "light" || value === "dark" || value === "system";
}

function readStoredPreference(): ThemePreference {
	try {
		const value = localStorage.getItem(STORAGE_KEY);
		return isThemePreference(value) ? value : "system";
	} catch {
		return "system";
	}
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
	if (preference !== "system") return preference;
	if (
		typeof window === "undefined" ||
		typeof window.matchMedia !== "function"
	) {
		return "light";
	}

	return window.matchMedia(SYSTEM_THEME_QUERY).matches ? "dark" : "light";
}

function applyTheme(theme: ResolvedTheme) {
	if (typeof document === "undefined") return;
	document.documentElement.classList.toggle("dark", theme === "dark");
}

function subscribeMediaQuery(
	mediaQuery: MediaQueryList,
	listener: (event: MediaQueryListEvent) => void,
): () => void {
	if (typeof mediaQuery.addEventListener === "function") {
		mediaQuery.addEventListener("change", listener);
		return () => mediaQuery.removeEventListener("change", listener);
	}

	mediaQuery.addListener(listener);
	return () => mediaQuery.removeListener(listener);
}

/** A small external store with an explicit, idempotent browser lifecycle. */
export function createThemeStore(): ThemeStore {
	let preference: ThemePreference = "system";
	let theme: ResolvedTheme | null = null;
	let initialized = false;
	let observer: MutationObserver | undefined;
	let unsubscribeMedia: (() => void) | undefined;
	const listeners = new Set<() => void>();

	const notify = () => {
		listeners.forEach((listener) => listener());
	};

	const applyPreference = (nextPreference: ThemePreference) => {
		preference = nextPreference;
		if (typeof window === "undefined" || typeof document === "undefined") {
			theme = null;
			return;
		}
		theme = resolveTheme(nextPreference);
		applyTheme(theme);
		notify();
	};

	const handleStorage = (event: StorageEvent) => {
		if (event.key === STORAGE_KEY || event.key === null) {
			applyPreference(readStoredPreference());
		}
	};

	const handleSystemChange = () => {
		if (preference === "system") applyPreference("system");
	};

	const initialize = () => {
		if (
			initialized ||
			typeof window === "undefined" ||
			typeof document === "undefined"
		) {
			return;
		}
		initialized = true;
		applyPreference(readStoredPreference());

		const root = document.documentElement;
		if (typeof MutationObserver === "function") {
			observer = new MutationObserver(() => {
				if (
					theme !== null &&
					root.classList.contains("dark") !== (theme === "dark")
				) {
					applyTheme(theme);
				}
			});
			observer.observe(root, {
				attributes: true,
				attributeFilter: ["class"],
			});
		}

		if (typeof window.matchMedia === "function") {
			unsubscribeMedia = subscribeMediaQuery(
				window.matchMedia(SYSTEM_THEME_QUERY),
				handleSystemChange,
			);
		}

		window.addEventListener("storage", handleStorage);
	};

	const dispose = () => {
		observer?.disconnect();
		observer = undefined;
		unsubscribeMedia?.();
		unsubscribeMedia = undefined;
		if (typeof window !== "undefined") {
			window.removeEventListener("storage", handleStorage);
		}
		initialized = false;
	};

	return {
		initialize,
		dispose,
		subscribe(listener) {
			if (typeof window !== "undefined") initialize();
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		getSnapshot: () => theme,
		getServerSnapshot: () => null,
		setPreference(nextPreference) {
			try {
				localStorage.setItem(STORAGE_KEY, nextPreference);
			} catch {
				// Keep the current tab usable when browser storage is unavailable.
			}

			applyPreference(nextPreference);
		},
	};
}
