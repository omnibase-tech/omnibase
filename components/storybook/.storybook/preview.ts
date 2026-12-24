import type { Preview } from "@storybook/react-vite";
// Compiled Basecoat + Tailwind CSS, produced by `bun run build` in components/mitosis
import "../../mitosis/dist/styles.css";
import "./preview.css";

// import { themes } from 'storybook/theming';

const preview: Preview = {
	parameters: {
		layout: "centered",
		// docs: {
		// 	theme: themes.dark,
		// },
	},
};

export default preview;
