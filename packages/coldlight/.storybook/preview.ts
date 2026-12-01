import type { Preview } from "@storybook/svelte-vite";

import "./preview.css";

const preview: Preview = {
	parameters: {
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
		// Accessibility violations fail the story tests (plan 0006 S0).
		a11y: {
			test: "error",
		},
	},
};

export default preview;
