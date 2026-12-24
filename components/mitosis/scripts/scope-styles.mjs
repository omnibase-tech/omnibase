import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";

// Tailwind + Basecoat compile to a stylesheet that expects to own the page.
// Rewrite it so it can be loaded into any app, in any import order:
//   - design tokens become defaults that the app's own tokens always override
//   - the CSS reset only touches elements rendered by our components
//   - page-level rules (html, body) and the bundled font are dropped
const here = dirname(fileURLToPath(import.meta.url));
const file = join(here, "..", "dist", "styles.css");

// Set on every generated element by the plugin in mitosis.config.cjs.
const MARKER = ":where([data-omnibase])";
const PAGE_SELECTORS = new Set(["html", "body", ":host", ":root"]);
// Without these, components inherit the font of the surrounding app.
const FONT_TOKENS = new Set(["--font-sans", "--default-font-family"]);

const root = postcss.parse(readFileSync(file, "utf8"));

function findLayer(name) {
	const layer = root.nodes.find(
		(node) =>
			node.type === "atrule" &&
			node.name === "layer" &&
			node.params === name &&
			node.nodes,
	);
	if (!layer) throw new Error(`@layer ${name} not found in dist/styles.css`);
	return layer;
}

function scopeSelector(selector) {
	return selectorParser((selectors) => {
		selectors.each((sel) => {
			// Only the last compound selector matches the styled element.
			const nodes = sel.nodes;
			const start = nodes.findLastIndex((n) => n.type === "combinator") + 1;
			const pseudoElement = nodes
				.slice(start)
				.find((n) => selectorParser.isPseudoElement(n));
			const marker = selectorParser().astSync(MARKER).first.first.clone();
			if (pseudoElement) sel.insertBefore(pseudoElement, marker);
			else sel.append(marker);
		});
	}).processSync(selector);
}

const theme = findLayer("theme");
const base = findLayer("base");

// 1. Tokens. :where() has no specificity and the theme layer is the lowest one
// apps use, so any app rule that sets the same variable wins.
theme.walkRules((rule) => {
	rule.selector = `:where(${rule.selector})`;
});
theme.walkDecls((decl) => {
	if (FONT_TOKENS.has(decl.prop)) decl.remove();
});

const tokenRules = root.nodes.filter(
	(node) => node.type === "rule" && [":root", ".dark"].includes(node.selector),
);
if (tokenRules.length < 2) {
	throw new Error("Basecoat's :root and .dark tokens not found");
}
for (const rule of tokenRules) {
	if (rule.selector === ".dark") {
		// Dark native controls for our elements, without changing the page.
		rule.walkDecls("color-scheme", (decl) => {
			base.append(
				postcss
					.rule({ selector: `:where(html.dark) ${MARKER}` })
					.append(decl.clone()),
			);
			decl.remove();
		});
		// Basecoat's dark variant also only reacts to html.dark.
		rule.selector = ":where(html.dark)";
	} else {
		rule.selector = ":where(:root)";
	}
	theme.append(rule.remove());
}

// 2. Reset.
base.walkRules((rule) => {
	if (rule.selector.includes(MARKER)) return;
	const selectors = rule.selectors.filter((s) => !PAGE_SELECTORS.has(s));
	if (selectors.length === 0) rule.remove();
	else rule.selector = selectors.map(scopeSelector).join(",");
});

// Fail the build if a Tailwind or Basecoat update adds new global rules.
root.each((node) => {
	if (node.type === "rule") {
		throw new Error(`Unlayered rule would override apps: ${node.selector}`);
	}
});

writeFileSync(file, root.toString());
console.log("scoped dist/styles.css");
