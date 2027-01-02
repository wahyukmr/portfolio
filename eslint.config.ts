import js from "@eslint/js";
import reactThree from "@react-three/eslint-plugin";
import type { ESLint, Linter } from "eslint";
import { defineConfig, globalIgnores } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import jsxA11y from "eslint-plugin-jsx-a11y";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unusedImports from "eslint-plugin-unused-imports";
import globals from "globals";
import tseslint from "typescript-eslint";

const sourceFiles = ["app/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"];
const configFiles = ["**/*.config.{js,mjs,cjs,ts,mts,cts}"];
const nodeFiles = ["scripts/**/*.{js,mjs,cjs,ts,mts,cts}"];
const unitTestFiles = ["tests/**/*.test.{js,mjs,cjs,ts,mts,cts}"];
const e2eTestFiles = ["tests/e2e/**/*.{js,mjs,cjs,ts,mts,cts,tsx}"];
const toolingFiles = [...nodeFiles, ...unitTestFiles, ...e2eTestFiles];

export default defineConfig([
	// 1. Ignore generated files & directories
	globalIgnores([
		"**/node_modules/**",
		"**/build/**",
		"**/dist/**",
		"**/coverage/**",
		"**/.netlify/**",
		"**/.react-router/**",
		"**/app/generated/**",
	]),

	// 2. Base JS & TypeScript rules
	js.configs.recommended,
	...tseslint.configs.recommended,

	// 3. JSX Accessibility (dibatasi ke sourceFiles)
	{
		...jsxA11y.flatConfigs.recommended,
		files: sourceFiles,
		rules: {
			...jsxA11y.flatConfigs.recommended.rules,
			"jsx-a11y/click-events-have-key-events": "error",
			"jsx-a11y/no-static-element-interactions": "error",
		},
	},

	// 4. React Hooks (dibatasi ke sourceFiles)
	{
		...reactHooks.configs.flat.recommended,
		files: sourceFiles,
	},

	// 5. Aplikasi Utama (Browser Environment + React + R3F + Imports)
	{
		files: sourceFiles,
		ignores: configFiles,
		languageOptions: {
			globals: {
				...globals.browser,
			},
			parserOptions: {
				ecmaFeatures: {
					jsx: true,
				},
			},
		},
		plugins: {
			react: react as unknown as ESLint.Plugin,
			"simple-import-sort": simpleImportSort,
			"unused-imports": unusedImports,
			"@react-three": reactThree as unknown as ESLint.Plugin,
		},
		settings: {
			react: {
				version: "detect",
			},
		},
		rules: {
			...react.configs.recommended.rules,
			...(reactThree.configs.recommended.rules as Linter.RulesRecord),

			// React 17+ / TypeScript / R3F adjustments
			"react/react-in-jsx-scope": "off",
			"react/jsx-uses-react": "off",
			"react/prop-types": "off",
			"react/no-unknown-property": "off",

			// Import sorting
			"simple-import-sort/imports": "error",
			"simple-import-sort/exports": "error",

			// Unused imports & variables
			"no-unused-vars": "off",
			"@typescript-eslint/no-unused-vars": "off",
			"unused-imports/no-unused-imports": "error",
			"unused-imports/no-unused-vars": [
				"warn",
				{
					vars: "all",
					varsIgnorePattern: "^_",
					args: "after-used",
					argsIgnorePattern: "^_",
					ignoreRestSiblings: true,
				},
			],
		},
	},

	// 6. Khusus File Konfigurasi & Server (Node Environment)
	{
		files: [
			...configFiles,
			...nodeFiles,
			...unitTestFiles,
			...e2eTestFiles,
			"react-router.config.ts",
			"**/entry.server.{js,jsx,ts,tsx}",
			"**/server/**",
		],
		languageOptions: {
			globals: {
				...globals.node,
			},
		},
	},

	{
		files: e2eTestFiles,
		languageOptions: {
			globals: {
				...globals.browser,
			},
		},
	},
	{
		files: toolingFiles,
		plugins: {
			"simple-import-sort": simpleImportSort,
			"unused-imports": unusedImports,
		},
		rules: {
			"simple-import-sort/imports": "error",
			"simple-import-sort/exports": "error",
			"no-unused-vars": "off",
			"@typescript-eslint/no-unused-vars": "off",
			"unused-imports/no-unused-imports": "error",
			"unused-imports/no-unused-vars": [
				"warn",
				{
					vars: "all",
					varsIgnorePattern: "^_",
					args: "after-used",
					argsIgnorePattern: "^_",
					ignoreRestSiblings: true,
				},
			],
		},
	},

	// 7. Prettier (wajib paling akhir)
	eslintConfigPrettier,
]);
