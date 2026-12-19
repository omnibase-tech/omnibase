import { spawnSync } from "node:child_process";
import { watch } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let timer;

console.log("Watching src/ ...");
watch(join(root, "src"), { recursive: true }, () => {
	clearTimeout(timer);
	timer = setTimeout(() => {
		spawnSync("bun", ["run", "build"], { cwd: root, stdio: "inherit" });
	}, 150);
});
