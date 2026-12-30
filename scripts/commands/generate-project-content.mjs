import { generateProjectContent } from "../content/project-content-generator.mjs";

try {
	const result = generateProjectContent();
	const action = result.changed ? "Generated" : "Verified";
	console.log(
		`${action} ${result.projectCount} localized project entries ` +
			"into app/generated/projects.ts and app/generated/project-bodies.ts.",
	);
} catch (error) {
	const message = error instanceof Error ? error.message : String(error);
	console.error(`Project content generation failed: ${message}`);
	process.exitCode = 1;
}
