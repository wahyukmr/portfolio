import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
	useSyncExternalStore,
} from "react";

import {
	createThemeStore,
	type ThemePreference,
	type ThemeStore,
} from "./theme-store";

const ThemeStoreContext = createContext<ThemeStore | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [store] = useState(() => createThemeStore());

	useEffect(() => {
		store.initialize();
		return store.dispose;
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

	return {
		theme,
		setThemePreference: (preference: ThemePreference) =>
			store.setPreference(preference),
	};
}
