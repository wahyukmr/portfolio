export default {
	// Formatting
	printWidth: 80,
	useTabs: true,
	semi: true,
	singleQuote: false,
	jsxSingleQuote: false,
	trailingComma: "all",
	bracketSpacing: true,
	arrowParens: "always",
	endOfLine: "lf",
	proseWrap: "preserve",

	// Tailwind CSS v4
	plugins: ["prettier-plugin-tailwindcss"],
	tailwindStylesheet: "./app/app.css",
	tailwindFunctions: ["clsx"],

	// Overrides khusus file Markdown agar frontmatter tidak terpecah
	overrides: [
		{
			files: ["*.md", "**/*.md"],
			options: {
				printWidth: 120,
			},
		},
	],
};
