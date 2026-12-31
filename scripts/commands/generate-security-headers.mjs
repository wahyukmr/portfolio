#!/usr/bin/env node

import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
	buildContentSecurityPolicy,
	collectInlineScriptHashes,
	collectInlineStyleHashes,
	createNetlifyHeadersFile,
	getNetlifyPathsForHtml,
	validateContentSecurityPolicy,
} from "../lib/security-policy.mjs";

const ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const OUTPUT_ROOT = path.resolve(
	process.env.STATIC_OUTPUT_ROOT ?? path.join(ROOT, "build", "client"),
);
const MAX_CSP_HEADER_BYTES = 4096;
const INTERNAL_HTML_FILES = new Set(["__spa-fallback.html"]);

function collectHtmlFiles(directory) {
	const files = [];
	for (const entry of readdirSync(directory, { withFileTypes: true }).sort(
		(left, right) => left.name.localeCompare(right.name),
	)) {
		const absolutePath = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectHtmlFiles(absolutePath));
		} else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) {
			files.push(absolutePath);
		} else if (entry.isSymbolicLink()) {
			throw new Error(
				`Refusing to generate security hashes from a symlink: ${absolutePath}`,
			);
		}
	}
	return files;
}

if (!existsSync(path.join(OUTPUT_ROOT, "index.html"))) {
	throw new Error(
		`Static build output is missing at ${OUTPUT_ROOT}. ` +
			"Run react-router build before generating security headers.",
	);
}

const htmlFiles = collectHtmlFiles(OUTPUT_ROOT);
const documentPolicies = [];
const routeOwners = new Map();
let fallbackPolicy;
let maximumPolicyBytes = 0;
let maximumPolicyPath = "";
let totalInlineScriptHashes = 0;
let totalInlineStyleHashes = 0;
let skippedInternalHtmlDocuments = 0;

for (const htmlPath of htmlFiles) {
	const relativePath = path
		.relative(OUTPUT_ROOT, htmlPath)
		.split(path.sep)
		.join("/");
	if (INTERNAL_HTML_FILES.has(relativePath)) {
		skippedInternalHtmlDocuments += 1;
		continue;
	}

	const html = readFileSync(htmlPath, "utf8");
	const scriptHashes = collectInlineScriptHashes(html);
	const styleHashes = collectInlineStyleHashes(html);
	const contentSecurityPolicy = buildContentSecurityPolicy({
		scriptHashes,
		styleHashes,
	});
	const validation = validateContentSecurityPolicy(contentSecurityPolicy, {
		expectedScriptHashes: scriptHashes,
		expectedStyleHashes: styleHashes,
	});
	if (!validation.valid) {
		throw new Error(
			`Generated CSP for ${relativePath} is invalid:\n- ${validation.errors.join("\n- ")}`,
		);
	}

	const policyBytes = Buffer.byteLength(contentSecurityPolicy, "utf8");
	if (policyBytes > MAX_CSP_HEADER_BYTES) {
		throw new Error(
			`Generated CSP for ${relativePath} is ${policyBytes} bytes; ` +
				`the configured header budget is ${MAX_CSP_HEADER_BYTES} bytes.`,
		);
	}

	const paths = getNetlifyPathsForHtml(relativePath);
	for (const routePath of paths) {
		const previousOwner = routeOwners.get(routePath);
		if (previousOwner) {
			throw new Error(
				`Multiple HTML documents claim ${routePath}: ${previousOwner} and ${relativePath}.`,
			);
		}
		routeOwners.set(routePath, relativePath);
		documentPolicies.push({ path: routePath, contentSecurityPolicy });
	}

	if (relativePath === "404.html") fallbackPolicy = contentSecurityPolicy;
	totalInlineScriptHashes += scriptHashes.length;
	totalInlineStyleHashes += styleHashes.length;
	if (policyBytes > maximumPolicyBytes) {
		maximumPolicyBytes = policyBytes;
		maximumPolicyPath = relativePath;
	}
}

if (documentPolicies.length === 0 || !fallbackPolicy) {
	throw new Error(
		`Static build output must contain 404.html to generate its fallback CSP.`,
	);
}

const headersPath = path.join(OUTPUT_ROOT, "_headers");
mkdirSync(OUTPUT_ROOT, { recursive: true });
writeFileSync(
	headersPath,
	createNetlifyHeadersFile({ documentPolicies, fallbackPolicy }),
	{ encoding: "utf8", mode: 0o644 },
);

console.log("Generated route-specific Netlify security headers");
console.log(`HTML documents scanned: ${htmlFiles.length}`);
console.log(
	`Public HTML documents: ${htmlFiles.length - skippedInternalHtmlDocuments}`,
);
console.log(`Internal HTML documents skipped: ${skippedInternalHtmlDocuments}`);
console.log(`Exact route rules generated: ${documentPolicies.length}`);
console.log(`Inline script hashes included: ${totalInlineScriptHashes}`);
console.log(`Inline style hashes included: ${totalInlineStyleHashes}`);
console.log(`Largest CSP: ${maximumPolicyBytes} bytes (${maximumPolicyPath})`);
console.log(`Unknown-route CSP source: 404.html`);
console.log(`Output: ${headersPath}`);
