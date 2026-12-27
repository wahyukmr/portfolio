/**
 * Validate the repository's pinned development toolchain without reading the
 * process environment directly. Keeping this logic pure makes the version
 * contract straightforward to test and reuse from the CLI.
 */
export function inspectToolchain({
	packageJson,
	nvmrc,
	nodeVersionFile,
	nodeVersion,
	npmUserAgent,
}) {
	const expectedNode = String(nvmrc ?? "").trim();
	const nodeVersionParts = expectedNode.match(/^(\d+)\.\d+\.\d+$/);
	const expectedNodeMajor = nodeVersionParts
		? Number(nodeVersionParts[1])
		: null;
	const expectedEngineRange = expectedNodeMajor
		? `>=${expectedNode} <${expectedNodeMajor + 1}`
		: null;
	const expectedNpm = packageJson?.packageManager?.match(/^npm@(.+)$/)?.[1];
	const actualNpm = String(npmUserAgent ?? "").match(/\bnpm\/([^\s]+)/)?.[1];
	const errors = [];

	if (!expectedNode) {
		errors.push(".nvmrc must contain the required Node.js version.");
	}
	if (!expectedNpm) {
		errors.push('package.json must pin packageManager as "npm@<version>".');
	}
	if (String(nodeVersionFile ?? "").trim() !== expectedNode) {
		errors.push(
			".nvmrc and .node-version must contain the same Node.js version.",
		);
	}
	if (
		!expectedEngineRange ||
		packageJson?.engines?.node !== expectedEngineRange
	) {
		errors.push(
			`package.json engines.node must be "${expectedEngineRange ?? "a valid Node.js major range"}".`,
		);
	}
	if (packageJson?.devEngines?.runtime?.name !== "node") {
		errors.push('package.json devEngines.runtime.name must be "node".');
	}
	if (packageJson?.devEngines?.runtime?.version !== expectedNode) {
		errors.push("package.json devEngines.runtime.version must match .nvmrc.");
	}
	if (packageJson?.devEngines?.runtime?.onFail !== "error") {
		errors.push('package.json devEngines.runtime.onFail must be "error".');
	}
	if (packageJson?.devEngines?.packageManager?.name !== "npm") {
		errors.push('package.json devEngines.packageManager.name must be "npm".');
	}
	if (packageJson?.devEngines?.packageManager?.version !== expectedNpm) {
		errors.push(
			"package.json devEngines.packageManager.version must match packageManager.",
		);
	}
	if (packageJson?.devEngines?.packageManager?.onFail !== "error") {
		errors.push(
			'package.json devEngines.packageManager.onFail must be "error".',
		);
	}
	if (nodeVersion !== expectedNode) {
		errors.push(
			`This project requires Node.js ${expectedNode}; found ${nodeVersion ?? "unknown"}.`,
		);
	}
	if (actualNpm !== expectedNpm) {
		errors.push(
			`This project requires npm ${expectedNpm}; found ${actualNpm ?? "an unknown npm version"}.`,
		);
	}

	return {
		expectedNode,
		expectedNpm,
		actualNpm: actualNpm ?? null,
		errors,
		valid: errors.length === 0,
	};
}
