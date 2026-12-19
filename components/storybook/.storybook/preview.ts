import type { Preview } from "@storybook/react-vite";
// Compiled Basecoat + Tailwind CSS, produced by `bun run build` in components/mitosis
import "../../mitosis/dist/styles.css";

const preview: Preview = {
	parameters: {
		layout: "centered",
	},
};

export default preview;
