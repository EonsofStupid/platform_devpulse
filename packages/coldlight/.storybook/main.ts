/**
 * @file .storybook/main.ts
 * @package @devpulse/coldlight
 *
 * ColdLight's workshop (plan 0006 W0). It runs from the package and imports
 * nothing from the app; the app's own Storybook shows the app's features.
 * Stories sit beside their components; the welcome and foundations pages
 * live in `stories/`.
 */

import type { StorybookConfig } from "@storybook/svelte-vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import type { PluginOption } from "vite";

/** Every plugin name in a Vite plugin list, nested lists and promises resolved. */
async function pluginNames(options: readonly PluginOption[]): Promise<string[]> {
	const names: string[] = [];
	for (const option of options) {
		const value = await option;
		if (Array.isArray(value)) names.push(...(await pluginNames(value)));
		else if (value && "name" in value) names.push(value.name);
	}
	return names;
}

const config: StorybookConfig = {
	stories: [
		"../stories/**/*.mdx",
		"../stories/**/*.stories.@(ts|svelte)",
		"../components/**/*.stories.@(ts|svelte)",
	],
	addons: [
		"@storybook/addon-svelte-csf",
		"@storybook/addon-a11y",
		"@storybook/addon-docs",
		"@storybook/addon-vitest",
	],
	framework: "@storybook/svelte-vite",
	// The package has no vite.config: Svelte compiles the components, and
	// Tailwind supplies the layout utilities ColdLight's components use.
	// Each is added once: the story tests run inside vitest.config.ts, which
	// already has Svelte. Svelte goes first: the docgen plugin reads its output.
	viteFinal: async (viteConfig) => {
		const plugins = viteConfig.plugins ?? [];
		const names = await pluginNames(plugins);
		const missing: PluginOption[] = [];
		if (!names.some((name) => name.startsWith("vite-plugin-svelte"))) missing.push(svelte());
		if (!names.some((name) => name.startsWith("@tailwindcss/vite"))) missing.push(tailwindcss());
		return { ...viteConfig, plugins: [...missing, ...plugins] };
	},
};

export default config;
