import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const frameworks = join(here, "..", "..", "frameworks");

// Mitosis never deletes files it no longer generates. Remove every generated
// src/ so renamed or deleted components do not linger and shadow new ones.
for (const name of readdirSync(frameworks)) {
	const src = join(frameworks, name, "src");
	if (statSync(join(frameworks, name)).isDirectory() && existsSync(src)) {
		rmSync(src, { recursive: true, force: true });
		console.log(`cleaned frameworks/${name}/src`);
	}
}
