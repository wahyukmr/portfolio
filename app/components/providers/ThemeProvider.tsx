import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
	useSyncExternalStore,
} from "react";

type ThemePreference = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

interface ThemeStore {
	initialize: () => void;
	subscribe: (listener: () => void) => () => void;
	getSnapshot: () => ResolvedTheme | null;
	getServerSnapshot: () => null;
	setPreference: (preference: ThemePreference) => void;
}

const STORAGE_KEY = "theme";
const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

const ThemeStoreContext = createContext<ThemeStore | null>(null);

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

function createThemeStore(): ThemeStore {
	let preference: ThemePreference = "system";
	let theme: ResolvedTheme | null = null;
	let initialized = false;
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

	const initialize = () => {
		if (initialized || typeof document === "undefined") return;
		initialized = true;

		applyPreference(readStoredPreference());

		const root = document.documentElement;
		const observer = new MutationObserver(() => {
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

		if (typeof window.matchMedia === "function") {
			const mediaQuery = window.matchMedia(SYSTEM_THEME_QUERY);
			mediaQuery.addEventListener("change", () => {
				if (preference === "system") applyPreference("system");
			});
		}

		window.addEventListener("storage", handleStorage);
	};

	return {
		initialize,
		subscribe(listener) {
			if (typeof window !== "undefined") {
				initialize();
			}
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

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [store] = useState(() => createThemeStore());

	useEffect(() => {
		store.initialize();
	}, [store]);

	return (
		<ThemeStoreContext.Provider value={store}>
			{children}
		</ThemeStoreContext.Provider>
	);
}

export function useTheme() {
	const store = useContext(ThemeStoreContext);
	if (!store) {
		throw new Error("useTheme must be used within ThemeProvider");
	}

	const theme = useSyncExternalStore(
		store.subscribe,
		store.getSnapshot,
		store.getServerSnapshot,
	);

	return { theme, setThemePreference: store.setPreference };
}
