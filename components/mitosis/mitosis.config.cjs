const NODE_TYPE = "@builder.io/mitosis/node";
const NOT_ELEMENTS = new Set(["slot", "template"]);

// Mark every element our components render, so that the CSS reset in styles.css
// applies to them and not to the rest of the app (see scripts/scope-styles.mjs).
function markElements(value) {
	if (Array.isArray(value)) {
		for (const item of value) markElements(item);
		return;
	}
	if (!value || typeof value !== "object") return;
	if (
		value["@type"] === NODE_TYPE &&
		/^[a-z][a-z0-9]*$/.test(value.name) &&
		!NOT_ELEMENTS.has(value.name) &&
		!value.properties._text &&
		!value.bindings._text
	) {
		value.properties["data-omnibase"] = "";
	}
	for (const child of Object.values(value)) markElements(child);
}

const markElementsPlugin = () => ({
	name: "mark-elements",
	json: {
		pre: (json) => {
			markElements(json.children);
			return json;
		},
	},
});

module.exports = {
	files: "src/**/*.lite.tsx",
	dest: "../frameworks",
	targets: ["react", "vue", "svelte"],
	commonOptions: { plugins: [markElementsPlugin] },
	options: {
		react: { typescript: true },
		vue: { typescript: true },
		svelte: { typescript: true },
	},
};
