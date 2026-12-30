import { afterEach, describe, expect, it, vi } from "vitest";

import { createThemeStore } from "../app/components/providers/theme-store";

class FakeMediaQueryList {
	matches = false;
	private listeners = new Set<(event: { matches: boolean }) => void>();

	addEventListener = vi.fn(
		(_type: string, listener: (event: { matches: boolean }) => void) => {
			this.listeners.add(listener);
		},
	);

	removeEventListener = vi.fn(
		(_type: string, listener: (event: { matches: boolean }) => void) => {
			this.listeners.delete(listener);
		},
	);

	addListener = vi.fn((listener: (event: { matches: boolean }) => void) => {
		this.listeners.add(listener);
	});

	removeListener = vi.fn((listener: (event: { matches: boolean }) => void) => {
		this.listeners.delete(listener);
	});

	dispatchChange(matches: boolean) {
		this.matches = matches;
		for (const listener of this.listeners) listener({ matches });
	}

	get listenerCount() {
		return this.listeners.size;
	}
}

class FakeMutationObserver {
	static instances: FakeMutationObserver[] = [];
	observe = vi.fn();
	disconnect = vi.fn();

	constructor(_callback: MutationCallback) {
		FakeMutationObserver.instances.push(this);
	}
}

function installBrowserEnvironment() {
	const classes = new Set<string>();
	const listeners = new Map<string, Set<EventListener>>();
	const mediaQuery = new FakeMediaQueryList();
	const storage = new Map<string, string>();

	const classList = {
		add: (value: string) => classes.add(value),
		remove: (value: string) => classes.delete(value),
		contains: (value: string) => classes.has(value),
		toggle: (value: string, force?: boolean) => {
			const shouldAdd = force ?? !classes.has(value);
			if (shouldAdd) classes.add(value);
			else classes.delete(value);
			return shouldAdd;
		},
	};
	const document = {
		documentElement: { classList },
	};
	const window = {
		matchMedia: vi.fn(() => mediaQuery),
		addEventListener: vi.fn((type: string, listener: EventListener) => {
			const group = listeners.get(type) ?? new Set<EventListener>();
			group.add(listener);
			listeners.set(type, group);
		}),
		removeEventListener: vi.fn((type: string, listener: EventListener) => {
			listeners.get(type)?.delete(listener);
		}),
		dispatchEvent: (event: Event) => {
			for (const listener of listeners.get(event.type) ?? []) listener(event);
		},
	};
	const localStorage = {
		getItem: vi.fn((key: string) => storage.get(key) ?? null),
		setItem: vi.fn((key: string, value: string) => storage.set(key, value)),
	};

	FakeMutationObserver.instances = [];
	vi.stubGlobal("window", window);
	vi.stubGlobal("document", document);
	vi.stubGlobal("localStorage", localStorage);
	vi.stubGlobal("MutationObserver", FakeMutationObserver);

	return {
		classList,
		localStorage,
		mediaQuery,
		mutationObservers: FakeMutationObserver.instances,
		storageListeners: () => listeners.get("storage")?.size ?? 0,
	};
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("theme external store lifecycle", () => {
	it("initializes idempotently and disposes every browser subscription", () => {
		const browser = installBrowserEnvironment();
		const store = createThemeStore();

		store.initialize();
		store.initialize();

		expect(browser.storageListeners()).toBe(1);
		expect(browser.mediaQuery.listenerCount).toBe(1);
		expect(browser.mutationObservers).toHaveLength(1);
		expect(browser.mutationObservers[0].observe).toHaveBeenCalledTimes(1);

		store.dispose();
		store.dispose();

		expect(browser.storageListeners()).toBe(0);
		expect(browser.mediaQuery.listenerCount).toBe(0);
		expect(browser.mutationObservers[0].disconnect).toHaveBeenCalledTimes(1);

		store.initialize();
		expect(browser.storageListeners()).toBe(1);
		expect(browser.mediaQuery.listenerCount).toBe(1);
		expect(browser.mutationObservers).toHaveLength(2);
		store.dispose();
	});

	it("follows system theme changes only while system preference is selected", () => {
		const browser = installBrowserEnvironment();
		const store = createThemeStore();
		const listener = vi.fn();
		const unsubscribe = store.subscribe(listener);

		browser.mediaQuery.dispatchChange(true);
		expect(store.getSnapshot()).toBe("dark");
		expect(browser.classList.contains("dark")).toBe(true);

		store.setPreference("light");
		expect(browser.localStorage.setItem).toHaveBeenLastCalledWith(
			"theme",
			"light",
		);
		expect(browser.classList.contains("dark")).toBe(false);

		browser.mediaQuery.dispatchChange(true);
		expect(store.getSnapshot()).toBe("light");
		expect(browser.classList.contains("dark")).toBe(false);

		unsubscribe();
		store.dispose();
		expect(listener).toHaveBeenCalled();
	});

	it("synchronizes another tab's preference from the storage event", () => {
		const browser = installBrowserEnvironment();
		const store = createThemeStore();
		store.initialize();

		browser.localStorage.setItem("theme", "dark");
		const storageEvent = Object.assign(new Event("storage"), {
			key: "theme",
		});
		(
			window as unknown as { dispatchEvent: (event: Event) => void }
		).dispatchEvent(storageEvent);

		expect(store.getSnapshot()).toBe("dark");
		expect(browser.classList.contains("dark")).toBe(true);
		store.dispose();
	});
});
