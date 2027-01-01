import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	clearRuntimeDiagnostics,
	getRuntimeDiagnostics,
	installRuntimeDiagnostics,
	reportRuntimeDiagnostic,
} from "../app/lib/diagnostics/runtime-diagnostics";

function createWindowTarget() {
	const listeners = new Map<string, EventListener>();
	const documentListeners = new Map<string, EventListener>();
	const target = {
		location: {
			pathname: "/en",
			search: "?token=private",
			hash: "#section",
		},
		addEventListener: (
			type: string,
			listener: EventListenerOrEventListenerObject,
		) => {
			listeners.set(
				type,
				typeof listener === "function"
					? listener
					: (event) => listener.handleEvent(event),
			);
		},
		removeEventListener: (type: string) => listeners.delete(type),
		document: {
			addEventListener: (type: string, listener: EventListener) => {
				documentListeners.set(type, listener);
			},
			removeEventListener: (type: string) => documentListeners.delete(type),
		},
	};

	return {
		window: target as unknown as Window,
		dispatch(type: string, event: Event) {
			listeners.get(type)?.call(target, event);
		},
		hasListener(type: string) {
			return listeners.has(type);
		},
		dispatchDocument(type: string, event: Event) {
			documentListeners.get(type)?.call(target.document, event);
		},
		hasDocumentListener(type: string) {
			return documentListeners.has(type);
		},
	};
}

describe("runtime diagnostics", () => {
	beforeEach(() => {
		clearRuntimeDiagnostics();
		vi.stubGlobal("window", createWindowTarget().window);
		vi.spyOn(console, "error").mockImplementation(() => undefined);
		vi.spyOn(console, "warn").mockImplementation(() => undefined);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		clearRuntimeDiagnostics();
	});

	it("redacts URLs, query values, and email addresses from records", () => {
		const record = reportRuntimeDiagnostic({
			severity: "error",
			source: "window.error",
			error: new Error(
				"Failed https://example.test/?token=abc user@example.test",
			),
			context: {
				phase: "bootstrap",
				reason: "Bearer secret-value",
			},
		});

		expect(record.route).toBe("/en");
		expect(record.message).toContain("[redacted-url]");
		expect(record.message).toContain("[redacted-email]");
		expect(record.message).not.toContain("abc");
		expect(record.message).not.toContain("user@example.test");
		expect(record.context).toEqual({
			phase: "bootstrap",
			reason: "Bearer [redacted]",
		});
		expect(console.error).toHaveBeenCalledOnce();
	});

	it("keeps only the most recent fifty records", () => {
		for (let index = 0; index < 55; index += 1) {
			reportRuntimeDiagnostic({
				severity: "warning",
				source: "hero.scene-timeout",
				message: `timeout-${index}`,
			});
		}

		const snapshot = getRuntimeDiagnostics();
		expect(snapshot).toHaveLength(50);
		expect(snapshot[0]?.message).toBe("timeout-5");
		expect(snapshot.at(-1)?.message).toBe("timeout-54");
	});

	it("returns a detached snapshot", () => {
		reportRuntimeDiagnostic({
			severity: "warning",
			source: "hero.model-fallback",
			message: "Using procedural fallback.",
			context: { component: "operator-model" },
		});

		const reported = reportRuntimeDiagnostic({
			severity: "warning",
			source: "hero.model-fallback",
			message: "Second fallback record.",
			context: { component: "operator-model" },
		});
		Reflect.set(reported.context!, "component", "mutated-return-value");

		const snapshot = getRuntimeDiagnostics();
		Reflect.set(snapshot[0]!.context!, "component", "mutated-snapshot");

		expect(getRuntimeDiagnostics()[0]?.context?.component).toBe(
			"operator-model",
		);
		expect(getRuntimeDiagnostics()[1]?.context?.component).toBe(
			"operator-model",
		);
	});

	it("captures uncaught errors and unhandled promise rejections", () => {
		const target = createWindowTarget();
		const cleanup = installRuntimeDiagnostics(target.window);

		target.dispatch("error", {
			target: target.window,
			error: new Error("Uncaught test failure"),
			message: "Uncaught test failure",
		} as unknown as Event);
		target.dispatch("unhandledrejection", {
			target: target.window,
			reason: new Error("Rejected test promise"),
		} as unknown as Event);

		expect(getRuntimeDiagnostics().map((record) => record.source)).toEqual([
			"window.error",
			"window.unhandled-rejection",
		]);

		cleanup();
		expect(target.hasListener("error")).toBe(false);
		expect(target.hasListener("unhandledrejection")).toBe(false);
		expect(target.hasDocumentListener("securitypolicyviolation")).toBe(false);
		target.dispatch("error", {
			target: target.window,
			error: new Error("After cleanup"),
			message: "After cleanup",
		} as unknown as Event);
		expect(getRuntimeDiagnostics()).toHaveLength(2);
	});

	it("records CSP violations without retaining the blocked resource URI", () => {
		const target = createWindowTarget();
		const cleanup = installRuntimeDiagnostics(target.window);
		target.dispatchDocument("securitypolicyviolation", {
			disposition: "enforce",
			effectiveDirective: "script-src-elem",
			violatedDirective: "script-src-elem",
			blockedURI: "https://example.test/private?token=secret",
		} as unknown as Event);

		expect(getRuntimeDiagnostics()[0]).toMatchObject({
			source: "document.csp-violation",
			severity: "error",
			context: {
				directive: "script-src-elem",
				disposition: "enforce",
			},
		});
		expect(JSON.stringify(getRuntimeDiagnostics())).not.toContain(
			"example.test",
		);

		cleanup();
	});

	it("classifies resource load failures without recording the resource URL", () => {
		const target = createWindowTarget();
		const cleanup = installRuntimeDiagnostics(target.window);
		target.dispatch("error", {
			target: { tagName: "IMG" },
		} as unknown as Event);

		expect(getRuntimeDiagnostics()[0]).toMatchObject({
			source: "window.resource-error",
			severity: "warning",
			context: { resourceType: "img" },
		});

		cleanup();
	});
});
