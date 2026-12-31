import * as fs from "node:fs";
import * as path from "node:path";

const RULES = [".env.*", "!.env.example"];

function hasRule(filePath: string, rules: string[]): boolean {
	if (!fs.existsSync(filePath)) return false;
	const lines = fs
		.readFileSync(filePath, "utf-8")
		.split(/\r?\n/)
		.map((line) => line.trim());
	return rules.some((rule) => lines.includes(rule));
}

export function ensureEnvFilesIgnored(projectRoot: string): void {
	const target = path.join(projectRoot, "omnibase", ".gitignore");
	if (
		hasRule(path.join(projectRoot, ".gitignore"), [
			".env.*",
			"omnibase/.env.*",
		]) ||
		hasRule(target, [".env.*"])
	) {
		return;
	}
	const current = fs.existsSync(target)
		? fs.readFileSync(target, "utf-8").replace(/\n*$/, "\n")
		: "";
	fs.writeFileSync(target, `${current}${RULES.join("\n")}\n`);
}
