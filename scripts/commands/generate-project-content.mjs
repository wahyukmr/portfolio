import { generateProjectContent } from "../content/project-content-generator.mjs";

try {
	const result = generateProjectContent();
	const action = result.changed ? "Generated" : "Verified";
	console.log(
		`${action} ${result.projectCount} localized project entries ` +
			"in app/generated/projects.ts.",
	);
} catch (error) {
	const message = error instanceof Error ? error.message : String(error);
	console.error(`Project content generation failed: ${message}`);
	process.exitCode = 1;
}
