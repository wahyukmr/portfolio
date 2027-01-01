export type RuntimeDiagnosticSeverity = "warning" | "error";

export type RuntimeDiagnosticSource =
	| "window.error"
	| "window.resource-error"
	| "window.unhandled-rejection"
	| "document.csp-violation"
	| "react.route-error-boundary"
	| "hero.scene-error-boundary"
	| "hero.model-fallback"
	| "hero.scene-timeout"
	| "hero.webgl-unavailable";

export type RuntimeDiagnosticContextValue = string | number | boolean;

export interface RuntimeDiagnosticInput {
	source: RuntimeDiagnosticSource;
	severity: RuntimeDiagnosticSeverity;
	error?: unknown;
	message?: string;
	context?: Readonly<Record<string, RuntimeDiagnosticContextValue>>;
}

export interface RuntimeDiagnosticRecord {
	timestamp: number;
	severity: RuntimeDiagnosticSeverity;
	source: RuntimeDiagnosticSource;
	name: string;
	message: string;
	route?: string;
	context?: Readonly<Record<string, RuntimeDiagnosticContextValue>>;
}

const MAX_RUNTIME_DIAGNOSTICS = 50;
const MAX_MESSAGE_LENGTH = 240;
const MAX_CONTEXT_ENTRIES = 8;
const DIAGNOSTIC_PREFIX = "[runtime-diagnostics]";
const ALLOWED_CONTEXT_KEYS = new Set([
	"component",
	"directive",
	"disposition",
	"phase",
	"reason",
	"resourceType",
	"status",
	"timeoutMs",
]);

const records: RuntimeDiagnosticRecord[] = [];

function sanitizeText(value: string): string {
	return value
		.replace(/https?:\/\/[^\s<>"')]+/gi, "[redacted-url]")
		.replace(/#[^\s<>"')]+/g, "[redacted-fragment]")
		.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
		.replace(/\b(bearer|basic)\s+[^\s,;]+/gi, "$1 [redacted]")
		.replace(
			/\b(authorization|cookie|token|secret|password)\s*[:=]\s*[^\s,;]+/gi,
			"$1=[redacted]",
		)
		.replace(/\bapi[_ -]?key\s*[:=]\s*[^\s,;]+/gi, "api-key=[redacted]")
		.replace(/\bset-cookie\s*[:=]\s*[^\s,;]+/gi, "set-cookie=[redacted]")
		.replace(/([?&][^=\s&?#]+)=([^&\s#]+)/g, "$1=[redacted]")
		.replace(/[\r\n\t]+/g, " ")
		.trim()
		.slice(0, MAX_MESSAGE_LENGTH);
}

function getErrorDetails(
	error: unknown,
	fallbackMessage: string,
): { name: string; message: string } {
	if (error instanceof Error) {
		return {
			name: sanitizeText(error.name || "Error") || "Error",
			message: sanitizeText(error.message || fallbackMessage),
		};
	}

	if (typeof error === "string") {
		return { name: "Error", message: sanitizeText(error || fallbackMessage) };
	}

	return {
		name: "RuntimeError",
		message: sanitizeText(fallbackMessage),
	};
}

function getCurrentRoute(): string | undefined {
	if (typeof window === "undefined") return undefined;

	const pathname = window.location?.pathname;
	if (typeof pathname !== "string" || !pathname.startsWith("/")) {
		return undefined;
	}

	return sanitizeText(pathname);
}

function sanitizeContext(
	context: RuntimeDiagnosticInput["context"],
): RuntimeDiagnosticRecord["context"] {
	if (!context) return undefined;

	const safeEntries = Object.entries(context)
		.filter(
			([key, value]) =>
				ALLOWED_CONTEXT_KEYS.has(key) &&
				(typeof value === "string" ||
					typeof value === "boolean" ||
					(typeof value === "number" && Number.isFinite(value))),
		)
		.slice(0, MAX_CONTEXT_ENTRIES)
		.map(([key, value]) => [
			key,
			typeof value === "string" ? sanitizeText(value) : value,
		]);

	return safeEntries.length > 0
		? (Object.fromEntries(safeEntries) as Record<
				string,
				RuntimeDiagnosticContextValue
			>)
		: undefined;
}

function cloneRecord(record: RuntimeDiagnosticRecord): RuntimeDiagnosticRecord {
	return {
		...record,
		context: record.context ? { ...record.context } : undefined,
	};
}

/**
 * Record a bounded, structured runtime event. Diagnostics stay in memory and
 * the browser console; this module does not persist or transmit visitor data.
 */
export function reportRuntimeDiagnostic(
	input: RuntimeDiagnosticInput,
): RuntimeDiagnosticRecord {
	const details = getErrorDetails(
		input.error,
		input.message || "An unexpected runtime condition occurred.",
	);
	const record: RuntimeDiagnosticRecord = {
		timestamp: Date.now(),
		severity: input.severity,
		source: input.source,
		name: details.name,
		message: details.message,
		route: getCurrentRoute(),
		context: sanitizeContext(input.context),
	};

	records.push(record);
	if (records.length > MAX_RUNTIME_DIAGNOSTICS) records.shift();

	const output = JSON.stringify(record);
	if (record.severity === "error") {
		console.error(DIAGNOSTIC_PREFIX, output);
	} else {
		console.warn(DIAGNOSTIC_PREFIX, output);
	}

	return cloneRecord(record);
}

/**
 * Return a snapshot so callers cannot mutate the internal diagnostics buffer.
 */
export function getRuntimeDiagnostics(): RuntimeDiagnosticRecord[] {
	return records.map(cloneRecord);
}

/**
 * Clear the in-memory buffer for tests and explicit diagnostics reset.
 */
export function clearRuntimeDiagnostics(): void {
	records.length = 0;
}

/** Install global browser listeners and return a complete cleanup function. */
export function installRuntimeDiagnostics(target: Window): () => void {
	const handleError: EventListener = (event) => {
		if (event.target !== target) {
			const resourceTarget = event.target as { tagName?: unknown } | null;
			const resourceType =
				typeof resourceTarget?.tagName === "string"
					? resourceTarget.tagName.toLowerCase()
					: "unknown";

			reportRuntimeDiagnostic({
				severity: "warning",
				source: "window.resource-error",
				message: "A browser resource failed to load.",
				context: { resourceType },
			});
			return;
		}

		const errorEvent = event as ErrorEvent;
		reportRuntimeDiagnostic({
			severity: "error",
			source: "window.error",
			error: errorEvent.error,
			message: errorEvent.message || "An uncaught browser error occurred.",
		});
	};

	const handleUnhandledRejection: EventListener = (event) => {
		const reason = (event as PromiseRejectionEvent).reason;
		reportRuntimeDiagnostic({
			severity: "error",
			source: "window.unhandled-rejection",
			error: reason,
			message: "An unhandled promise rejection occurred.",
		});
	};

	const handleCspViolation: EventListener = (event) => {
		const violation = event as SecurityPolicyViolationEvent;
		reportRuntimeDiagnostic({
			severity: violation.disposition === "enforce" ? "error" : "warning",
			source: "document.csp-violation",
			message: "The browser reported a Content Security Policy violation.",
			context: {
				directive:
					violation.effectiveDirective ||
					violation.violatedDirective ||
					"unknown",
				disposition: violation.disposition || "unknown",
			},
		});
	};

	target.addEventListener("error", handleError, true);
	target.addEventListener("unhandledrejection", handleUnhandledRejection);
	target.document.addEventListener(
		"securitypolicyviolation",
		handleCspViolation,
	);

	return () => {
		target.removeEventListener("error", handleError, true);
		target.removeEventListener("unhandledrejection", handleUnhandledRejection);
		target.document.removeEventListener(
			"securitypolicyviolation",
			handleCspViolation,
		);
	};
}
