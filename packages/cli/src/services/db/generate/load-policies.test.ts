import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import path from "node:path";

const TSX = require.resolve("tsx/cjs");

const POLICY = `import { definePolicy } from "@omnibase/cli/db/policies";
definePolicy("tasks", { select: { auth: { using: true } } });
`;

describe("loadPolicies", () => {
	let tmp: string;

	beforeAll(() => {
		tmp = fs.mkdtempSync(path.join(os.tmpdir(), "omni-policies-"));
	});
	afterAll(() => {
		fs.rmSync(tmp, { recursive: true, force: true });
	});

	function load(): string {
		const script = `
			const { loadPolicies } = require(${JSON.stringify(path.join(import.meta.dir, "load-policies.ts"))});
			const { getRegistry } = require(${JSON.stringify(path.join(import.meta.dir, "policies.ts"))});
			loadPolicies(${JSON.stringify(tmp)}).then(
				() => console.log([...getRegistry().keys()].join()),
				(e) => console.log(e.message.split("\\n")[0]),
			);`;
		return execFileSync("node", ["--require", TSX, "-e", script], {
			cwd: tmp,
			encoding: "utf8",
		}).trim();
	}

	test("uses the running CLI when the project doesn't have its own", () => {
		fs.writeFileSync(path.join(tmp, "index.ts"), "export {};\n");
		fs.writeFileSync(path.join(tmp, "tasks.ts"), POLICY);
		expect(load()).toBe("tasks");
	});

	test("uses the running CLI when the project has another copy", () => {
		const copy = path.join(tmp, "node_modules/@omnibase/cli");
		fs.mkdirSync(copy, { recursive: true });
		fs.writeFileSync(
			path.join(copy, "package.json"),
			JSON.stringify({
				name: "@omnibase/cli",
				exports: { "./db/policies": "./policies.js" },
			}),
		);
		fs.writeFileSync(
			path.join(copy, "policies.js"),
			"exports.definePolicy = () => {};\n",
		);
		expect(load()).toBe("tasks");
	});

	test("names the file that can't be loaded", () => {
		fs.writeFileSync(path.join(tmp, "tasks.ts"), 'import "./missing";\n');
		expect(load()).toBe(
			"Failed to load policy file tasks.ts: Cannot find module './missing'",
		);
	});
});
