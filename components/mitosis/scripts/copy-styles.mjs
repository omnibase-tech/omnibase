import { copyFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = join(here, "..", "dist", "styles.css");
const frameworks = join(here, "..", "..", "frameworks");

if (!existsSync(css)) {
	console.error("dist/styles.css not found, run build:css first");
	process.exit(1);
}

// Ship the compiled Basecoat + Tailwind CSS next to every framework package.
for (const name of readdirSync(frameworks)) {
	const dir = join(frameworks, name);
	if (statSync(dir).isDirectory()) {
		copyFileSync(css, join(dir, "styles.css"));
		console.log(`styles.css -> frameworks/${name}/`);
	}
}
