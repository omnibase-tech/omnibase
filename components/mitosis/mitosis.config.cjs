module.exports = {
	files: "src/**/*.lite.tsx",
	dest: "../frameworks",
	targets: ["react", "vue", "svelte"],
	options: {
		react: { typescript: true },
		vue: { typescript: true },
		svelte: { typescript: true },
	},
};
