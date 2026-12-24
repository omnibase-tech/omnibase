import {
	mkdirSync,
	readdirSync,
	readFileSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..", "src");
const frameworks = join(here, "..", "..", "frameworks");

// Mitosis only compiles *.lite.tsx. Barrel files (index.ts) are plain
// re-exports, so copy them next to the generated components and point the
// re-exports at each framework's file extension.
const extensions = { react: "", vue: ".vue", svelte: ".svelte" };

function findBarrels(dir) {
	const found = [];
	for (const entry of readdirSync(dir)) {
		const path = join(dir, entry);
		if (statSync(path).isDirectory()) found.push(...findBarrels(path));
		else if (entry === "index.ts") found.push(path);
	}
	return found;
}

for (const barrel of findBarrels(src)) {
	const rel = relative(src, barrel);
	const code = readFileSync(barrel, "utf8");
	for (const [framework, ext] of Object.entries(extensions)) {
		const out = join(frameworks, framework, "src", rel);
		mkdirSync(dirname(out), { recursive: true });
		writeFileSync(out, code.replace(/from "(\.[^"]+)"/g, `from "$1${ext}"`));
		console.log(`${rel} -> frameworks/${framework}/src/${rel}`);
	}
}
