import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as ts from "typescript";
import { describe, expect, it } from "vitest";

const REPOSITORY_ROOT = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const APP_ROOT = path.join(REPOSITORY_ROOT, "app");
const SCRIPT_ROOT = path.join(REPOSITORY_ROOT, "scripts");
const SOURCE_EXTENSIONS = new Set([
	".ts",
	".tsx",
	".mts",
	".cts",
	".js",
	".jsx",
	".mjs",
	".cjs",
]);
const ROOT_BUILD_CONFIGS = [
	"react-router.config.ts",
	"vite.config.ts",
	"vitest.config.ts",
	"playwright.config.mjs",
	"eslint.config.ts",
	"prettier.config.ts",
];
const ALLOWED_BUILD_CONFIG_APP_MODULES = new Set([
	"app/lib/locale-config.ts",
	"app/lib/site-config.ts",
	"app/routes.ts",
]);
const ALLOWED_BUILD_SCRIPT_APP_MODULES = new Set([
	"app/features/projects/content/project-content.ts",
	"app/features/projects/seo/social-cards.ts",
	"app/lib/content/url-policy.ts",
	"app/lib/locale-config.ts",
	"app/lib/seo.ts",
	"app/lib/site-config.ts",
]);

type Layer =
	| "lib"
	| "components"
	| "routes"
	| "feature"
	| "scripts"
	| "build-config"
	| "other";

interface ModuleReference {
	importer: string;
	target: string;
	specifier: string;
}

function toPosix(value: string): string {
	return value.split(path.sep).join("/");
}

function walkSourceFiles(directory: string): string[] {
	if (!statSync(directory).isDirectory()) return [];

	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const absolutePath = path.join(directory, entry.name);
		if (entry.isDirectory()) return walkSourceFiles(absolutePath);
		return SOURCE_EXTENSIONS.has(path.extname(entry.name))
			? [absolutePath]
			: [];
	});
}

function resolveLocalModule(
	importer: string,
	specifier: string,
): string | undefined {
	let candidate: string;
	if (specifier.startsWith("~/")) {
		candidate = path.join(APP_ROOT, specifier.slice(2));
	} else if (specifier.startsWith(".")) {
		candidate = path.resolve(path.dirname(importer), specifier);
	} else {
		return undefined;
	}

	const candidates = path.extname(candidate)
		? [candidate]
		: [
				candidate,
				...Array.from(
					SOURCE_EXTENSIONS,
					(extension) => `${candidate}${extension}`,
				),
				...Array.from(SOURCE_EXTENSIONS, (extension) =>
					path.join(candidate, `index${extension}`),
				),
			];

	return candidates.find((filePath) => {
		try {
			return statSync(filePath).isFile();
		} catch {
			return false;
		}
	});
}

function getModuleSpecifiers(filePath: string): string[] {
	const source = readFileSync(filePath, "utf8");
	const sourceFile = ts.createSourceFile(
		filePath,
		source,
		ts.ScriptTarget.Latest,
		true,
		filePath.endsWith(".tsx")
			? ts.ScriptKind.TSX
			: [".js", ".jsx", ".mjs", ".cjs"].includes(path.extname(filePath))
				? ts.ScriptKind.JS
				: ts.ScriptKind.TS,
	);
	const specifiers: string[] = [];

	for (const statement of sourceFile.statements) {
		if (
			ts.isImportDeclaration(statement) ||
			ts.isExportDeclaration(statement)
		) {
			const moduleSpecifier = statement.moduleSpecifier;
			if (moduleSpecifier && ts.isStringLiteral(moduleSpecifier)) {
				specifiers.push(moduleSpecifier.text);
			}
		}
	}

	const visit = (node: ts.Node) => {
		if (
			ts.isCallExpression(node) &&
			(node.expression.kind === ts.SyntaxKind.ImportKeyword ||
				(ts.isIdentifier(node.expression) &&
					node.expression.text === "require")) &&
			node.arguments.length === 1 &&
			ts.isStringLiteral(node.arguments[0])
		) {
			specifiers.push(node.arguments[0].text);
		}

		if (
			ts.isImportTypeNode(node) &&
			ts.isLiteralTypeNode(node.argument) &&
			ts.isStringLiteral(node.argument.literal)
		) {
			specifiers.push(node.argument.literal.text);
		}

		ts.forEachChild(node, visit);
	};
	visit(sourceFile);

	return [...new Set(specifiers)];
}

function collectModuleReferences(): ModuleReference[] {
	const files = [
		...walkSourceFiles(APP_ROOT),
		...walkSourceFiles(SCRIPT_ROOT),
		...ROOT_BUILD_CONFIGS.map((fileName) =>
			path.join(REPOSITORY_ROOT, fileName),
		),
	];

	return files.flatMap((importer) =>
		getModuleSpecifiers(importer).flatMap((specifier) => {
			const target = resolveLocalModule(importer, specifier);
			return target ? [{ importer, target, specifier }] : [];
		}),
	);
}

function getLayer(relativePath: string): Layer {
	if (ROOT_BUILD_CONFIGS.includes(relativePath)) return "build-config";
	if (relativePath.startsWith("app/lib/")) return "lib";
	if (relativePath.startsWith("app/components/")) return "components";
	if (relativePath.startsWith("app/routes/")) return "routes";
	if (relativePath.startsWith("app/features/")) return "feature";
	if (relativePath.startsWith("scripts/")) return "scripts";
	return "other";
}

function getFeatureName(relativePath: string): string | undefined {
	return relativePath.match(/^app\/features\/([^/]+)\//)?.[1];
}

function getPublicFeatureEntries(featureName: string | undefined): Set<string> {
	return featureName
		? new Set([
				`app/features/${featureName}/index.ts`,
				`app/features/${featureName}/detail.ts`,
			])
		: new Set();
}

function getBoundaryViolation(reference: ModuleReference): string | undefined {
	const importerPath = toPosix(
		path.relative(REPOSITORY_ROOT, reference.importer),
	);
	const targetPath = toPosix(path.relative(REPOSITORY_ROOT, reference.target));
	const importerLayer = getLayer(importerPath);
	const targetLayer = getLayer(targetPath);

	if (
		targetLayer === "scripts" &&
		!new Set<Layer>(["scripts", "build-config"]).has(importerLayer)
	) {
		return `${importerPath} must not depend on build-time script ${targetPath}`;
	}

	if (targetLayer === "build-config" && importerLayer !== "build-config") {
		return `${importerPath} (application module) must not depend on build configuration ${targetPath}`;
	}

	if (
		importerLayer === "build-config" &&
		targetPath.startsWith("app/") &&
		!ALLOWED_BUILD_CONFIG_APP_MODULES.has(targetPath)
	) {
		return `${importerPath} (build configuration) must only depend on build-safe app modules, not ${targetPath}`;
	}

	if (
		importerLayer === "lib" &&
		targetPath.startsWith("app/") &&
		targetLayer !== "lib"
	) {
		return `${importerPath} (shared lib) must not depend on application module ${targetPath}`;
	}

	if (
		importerLayer === "components" &&
		targetPath.startsWith("app/") &&
		!["components", "lib"].includes(targetLayer)
	) {
		return `${importerPath} (site/shared component) must not depend on application module ${targetPath}`;
	}

	if (
		importerLayer === "feature" &&
		targetPath.startsWith("app/components/ui/")
	) {
		return `${importerPath} (feature) must not depend on site-chrome module ${targetPath}`;
	}

	if (importerLayer === "routes" && targetPath.startsWith("app/generated/")) {
		return `${importerPath} (route adapter) must consume generated data through a feature API, not ${targetPath}`;
	}

	if (importerLayer === "routes" && targetLayer === "feature") {
		const featureName = getFeatureName(targetPath);
		if (!getPublicFeatureEntries(featureName).has(targetPath)) {
			return `${importerPath} must import ${featureName} through its public feature entry, not ${targetPath}`;
		}
	}

	if (importerLayer === "feature") {
		if (targetLayer === "routes") {
			return `${importerPath} (feature) must not depend on route module ${targetPath}`;
		}

		const importerFeature = getFeatureName(importerPath);
		const targetFeature = getFeatureName(targetPath);
		if (
			targetLayer === "feature" &&
			importerFeature !== targetFeature &&
			!getPublicFeatureEntries(targetFeature).has(targetPath)
		) {
			return `${importerPath} must access ${targetFeature} through its public feature entry, not ${targetPath}`;
		}
	}

	if (
		importerLayer === "scripts" &&
		targetPath.startsWith("app/") &&
		!ALLOWED_BUILD_SCRIPT_APP_MODULES.has(targetPath)
	) {
		return `${importerPath} (build-time script) must not depend on runtime modules; it must only depend on build-safe app modules, not ${targetPath}`;
	}

	return undefined;
}

function describeViolation(reference: ModuleReference): string {
	return (
		getBoundaryViolation(reference) ??
		`No dependency-boundary violation for ${reference.specifier}`
	);
}

describe("application dependency boundaries", () => {
	it("keeps current local imports within the documented dependency direction", () => {
		const violations = collectModuleReferences()
			.map((reference) => getBoundaryViolation(reference))
			.filter((message): message is string => Boolean(message));

		expect(violations, violations.join("\n")).toEqual([]);
	});

	it("rejects application dependencies on root build configuration", () => {
		const violation = describeViolation({
			importer: path.join(APP_ROOT, "lib", "seo.ts"),
			target: path.join(REPOSITORY_ROOT, "vite.config.ts"),
			specifier: "../../vite.config",
		});

		expect(violation).toMatch(/must not depend on build configuration/);
	});

	it("rejects route modules that bypass feature APIs for generated data", () => {
		const violation = describeViolation({
			importer: path.join(APP_ROOT, "routes", "projects.tsx"),
			target: path.join(APP_ROOT, "generated", "projects.ts"),
			specifier: "~/generated/projects",
		});

		expect(violation).toMatch(/consume generated data through a feature API/);
	});

	it("rejects feature dependencies on site-wide navigation and theme controls", () => {
		const violation = describeViolation({
			importer: path.join(
				APP_ROOT,
				"features",
				"projects",
				"components",
				"ProjectCard.tsx",
			),
			target: path.join(APP_ROOT, "components", "ui", "Navbar.tsx"),
			specifier: "~/components/ui/Navbar",
		});

		expect(violation).toMatch(/feature.*must not depend on site-chrome/);
	});

	it("rejects shared-library dependencies on feature internals", () => {
		const violation = describeViolation({
			importer: path.join(APP_ROOT, "lib", "seo.ts"),
			target: path.join(
				APP_ROOT,
				"features",
				"projects",
				"data",
				"projects.ts",
			),
			specifier: "~/features/projects/data/projects",
		});

		expect(violation).toMatch(/shared lib.*must not depend on/);
	});

	it("rejects route imports that bypass a feature public entry point", () => {
		const violation = describeViolation({
			importer: path.join(APP_ROOT, "routes", "projects.tsx"),
			target: path.join(
				APP_ROOT,
				"features",
				"projects",
				"data",
				"projects.ts",
			),
			specifier: "~/features/projects/data/projects",
		});

		expect(violation).toMatch(/public feature entry/);
	});

	it("allows route composition through a feature public entry point", () => {
		const violation = getBoundaryViolation({
			importer: path.join(APP_ROOT, "routes", "projects.tsx"),
			target: path.join(APP_ROOT, "features", "projects", "index.ts"),
			specifier: "~/features/projects",
		});

		expect(violation).toBeUndefined();
	});

	it("allows detail routes to use the explicit detail public entry point", () => {
		const violation = getBoundaryViolation({
			importer: path.join(APP_ROOT, "routes", "project-detail.tsx"),
			target: path.join(APP_ROOT, "features", "projects", "detail.ts"),
			specifier: "~/features/projects/detail",
		});

		expect(violation).toBeUndefined();
	});

	it("scans ESM build scripts rather than only TypeScript application files", () => {
		const references = collectModuleReferences();
		expect(
			references.some(
				(reference) =>
					toPosix(path.relative(REPOSITORY_ROOT, reference.importer)) ===
						"scripts/commands/verify-static-output.mjs" &&
					toPosix(path.relative(REPOSITORY_ROOT, reference.target)) ===
						"app/features/projects/seo/social-cards.ts",
			),
		).toBe(true);
	});

	it("rejects build configuration dependencies on feature implementation modules", () => {
		const violation = describeViolation({
			importer: path.join(REPOSITORY_ROOT, "vite.config.ts"),
			target: path.join(
				APP_ROOT,
				"features",
				"home",
				"hero-scene",
				"HeroSceneCanvas.tsx",
			),
			specifier: "./app/features/home/hero-scene/HeroSceneCanvas",
		});

		expect(violation).toMatch(/build configuration.*build-safe app modules/);
	});

	it("rejects build configuration dependencies on browser-oriented shared modules", () => {
		const violation = describeViolation({
			importer: path.join(REPOSITORY_ROOT, "vite.config.ts"),
			target: path.join(APP_ROOT, "lib", "i18n.ts"),
			specifier: "./app/lib/i18n",
		});

		expect(violation).toMatch(/build-safe app modules/);
	});

	it("rejects build scripts that import browser-oriented shared modules", () => {
		const violation = describeViolation({
			importer: path.join(SCRIPT_ROOT, "commands", "verify-static-output.mjs"),
			target: path.join(APP_ROOT, "lib", "use-locale-translation.ts"),
			specifier: "../../app/lib/use-locale-translation.ts",
		});

		expect(violation).toMatch(/build-safe app modules/);
	});

	it("allows build configuration to use the locale and site-origin primitives", () => {
		const localeViolation = getBoundaryViolation({
			importer: path.join(REPOSITORY_ROOT, "react-router.config.ts"),
			target: path.join(APP_ROOT, "lib", "locale-config.ts"),
			specifier: "./app/lib/locale-config",
		});
		const siteViolation = getBoundaryViolation({
			importer: path.join(REPOSITORY_ROOT, "react-router.config.ts"),
			target: path.join(APP_ROOT, "lib", "site-config.ts"),
			specifier: "./app/lib/site-config",
		});

		expect(localeViolation).toBeUndefined();
		expect(siteViolation).toBeUndefined();
	});

	it("allows build scripts to depend on pure project compiler modules", () => {
		const violation = getBoundaryViolation({
			importer: path.join(
				SCRIPT_ROOT,
				"commands",
				"generate-project-content.mjs",
			),
			target: path.join(
				APP_ROOT,
				"features",
				"projects",
				"content",
				"project-content.ts",
			),
			specifier: "../../app/features/projects/content/project-content.ts",
		});

		expect(violation).toBeUndefined();
	});

	it("rejects build scripts that import browser-facing feature components", () => {
		const violation = describeViolation({
			importer: path.join(SCRIPT_ROOT, "commands", "verify-static-output.mjs"),
			target: path.join(
				APP_ROOT,
				"features",
				"home",
				"hero-scene",
				"HeroSceneCanvas.tsx",
			),
			specifier: "../../app/features/home/hero-scene/HeroSceneCanvas.tsx",
		});

		expect(violation).toMatch(
			/build-time script.*must not depend on runtime module/,
		);
	});

	it("rejects application modules that depend on build-time scripts", () => {
		const violation = describeViolation({
			importer: path.join(APP_ROOT, "lib", "seo.ts"),
			target: path.join(
				SCRIPT_ROOT,
				"content",
				"project-content-generator.mjs",
			),
			specifier: "../../scripts/content/project-content-generator.mjs",
		});

		expect(violation).toMatch(/must not depend on build-time script/);
	});

	it("rejects a feature importing another feature's internal module", () => {
		const violation = describeViolation({
			importer: path.join(
				APP_ROOT,
				"features",
				"home",
				"data",
				"capabilities.ts",
			),
			target: path.join(
				APP_ROOT,
				"features",
				"projects",
				"data",
				"projects.ts",
			),
			specifier: "~/features/projects/data/projects",
		});

		expect(violation).toMatch(/public feature entry/);
	});

	it("allows a feature to depend on another feature's public entry point", () => {
		const violation = getBoundaryViolation({
			importer: path.join(
				APP_ROOT,
				"features",
				"home",
				"data",
				"capabilities.ts",
			),
			target: path.join(APP_ROOT, "features", "projects", "index.ts"),
			specifier: "~/features/projects",
		});

		expect(violation).toBeUndefined();
	});

	it("rejects shared site components that import feature modules", () => {
		const violation = describeViolation({
			importer: path.join(APP_ROOT, "components", "ui", "Navbar.tsx"),
			target: path.join(APP_ROOT, "features", "projects", "index.ts"),
			specifier: "~/features/projects",
		});

		expect(violation).toMatch(/site\/shared component.*must not depend on/);
	});

	it("rejects feature dependencies on route modules", () => {
		const violation = describeViolation({
			importer: path.join(
				APP_ROOT,
				"features",
				"home",
				"data",
				"capabilities.ts",
			),
			target: path.join(APP_ROOT, "routes", "projects.tsx"),
			specifier: "~/routes/projects",
		});

		expect(violation).toMatch(/feature.*must not depend on route module/);
	});

	it("rejects build scripts that import locale translation resources", () => {
		const violation = describeViolation({
			importer: path.join(SCRIPT_ROOT, "commands", "verify-static-output.mjs"),
			target: path.join(APP_ROOT, "lib", "translations", "en.json"),
			specifier: "../../app/lib/translations/en.json",
		});

		expect(violation).toMatch(
			/build-time script.*must not depend on runtime module/,
		);
	});
});
