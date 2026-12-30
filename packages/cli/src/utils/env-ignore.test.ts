import { afterEach, beforeEach, expect, test } from "bun:test";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ensureEnvFilesIgnored } from "./env-ignore";

let root: string;
let ignoreFile: string;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "omni-env-ignore-"));
	mkdirSync(join(root, "omnibase"));
	ignoreFile = join(root, "omnibase", ".gitignore");
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

test("adds the rule once and keeps what is there", () => {
	writeFileSync(ignoreFile, "environments");
	ensureEnvFilesIgnored(root);
	ensureEnvFilesIgnored(root);
	expect(readFileSync(ignoreFile, "utf-8")).toBe(
		"environments\n.env.*\n!.env.example\n",
	);
});

test("leaves projects that already ignore the files alone", () => {
	writeFileSync(join(root, ".gitignore"), "omnibase/.env.*\n");
	ensureEnvFilesIgnored(root);
	expect(existsSync(ignoreFile)).toBe(false);
});
