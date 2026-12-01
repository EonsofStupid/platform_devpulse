/**
 * @file vitest.config.ts
 * @package @devpulse/coldlight
 *
 * ColdLight's component tests — Vitest 5 browser mode (Chromium via Playwright).
 *
 * Dev:  headed browser, no coverage, no traces
 * CI:   headless, coverage v8, traces on failure, screenshot on failure
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isCI = !!process.env.CI;

export default defineConfig({
	test: {
		// No pinned port: Vitest takes the next free one. A pinned start inside a range the
		// OS refuses (51205–54179 on the dev machine) scanned ~3000 ports before starting.
		api: {
			host: "127.0.0.1",
		},
		// V8 coverage — AST-aware remapping
		coverage: {
			provider: "v8",
			enabled: isCI,
			include: ["**/*.{ts,svelte}"],
			exclude: [
				"**/*.test.ts",
				"**/*.spec.ts",
				"**/*.stories.svelte",
				"**/.cowlevel/**",
				"**/node_modules/**",
			],
			reporter: isCI ? ["text", "json", "html", "lcov"] : ["text"],
			reportsDirectory: "./coverage",
		},
		// Both projects run in the same browser setup (`extends: true`). Svelte is
		// per project: the storybook project gets it from .storybook/main.ts, and
		// a second copy would compile each component twice.
		projects: [
			{
				extends: true,
				plugins: [svelte()],
				test: {
					name: "unit",
					// Tests are `*.test.ts`. `primitives/<kind>/<kind>.spec.ts` are the primitives' a11y
					// specs (`definePrimitive`), not test suites.
					include: ["**/*.test.{js,ts}"],
					exclude: ["**/node_modules/**", ".cowlevel/**"],
					setupFiles: ["vitest-browser-svelte"],
				},
			},
			{
				extends: true,
				// The stories in the workshop's config run as tests, accessibility included.
				plugins: [storybookTest({ configDir: path.join(__dirname, ".storybook") })],
				// Headless always, as in the app's storybook project.
				test: { name: "storybook", browser: { headless: true } },
			},
		],
		browser: {
			enabled: true,
			provider: playwright(),
			instances: [{ browser: "chromium" }],
			// headless defaults to process.env.CI — explicit for clarity
			headless: isCI,
			// Playwright traces for debugging CI failures
			trace: isCI ? "retain-on-failure" : "off",
			// Screenshot on test failure in CI
			screenshotFailures: isCI,
			// Migrating these tests to Vitest 5's exact text matching takes a suite run.
			locators: { exact: false },
		},
	},
});
