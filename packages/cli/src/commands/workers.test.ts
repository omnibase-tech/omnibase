import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import {
	assertWorkerDeploySupported,
	assertWranglerConfigFilled,
	packageWorkerBundle,
} from "./workers";

function makeWorkersDir(root: string): string {
	const workersDir = join(root, "omnibase", "workers");
	mkdirSync(join(workersDir, ".bundle"), { recursive: true });
	writeFileSync(
		join(workersDir, "wrangler.toml"),
		`name = "dashboard"
main = "src/index.ts"

[vars]
WEBSITE_URL = "{WEBSITE_URL}"
DATABASE_URL = "literal-db-url"
`,
	);
	writeFileSync(join(workersDir, ".bundle", "index.js"), "export default {};");
	return workersDir;
}

test("packageWorkerBundle interpolates {VAR} from the secrets map", async () => {
	const root = mkdtempSync(join(tmpdir(), "omni-bundle-"));
	try {
		const bundle = await packageWorkerBundle(makeWorkersDir(root), {
			WEBSITE_URL: "https://dev.omnibase.tech",
		});

		const zip = await JSZip.loadAsync(bundle);
		const config = JSON.parse(await zip.file("wrangler.json")?.async("string"));

		expect(config.vars.WEBSITE_URL).toBe("https://dev.omnibase.tech");
		expect(config.vars.DATABASE_URL).toBe("literal-db-url");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("packageWorkerBundle leaves undeclared vars and unresolved {VAR} untouched", async () => {
	const root = mkdtempSync(join(tmpdir(), "omni-bundle-"));
	try {
		const bundle = await packageWorkerBundle(makeWorkersDir(root), {
			COOKIE_SECRET: "super-secret",
		});

		const zip = await JSZip.loadAsync(bundle);
		const config = JSON.parse(await zip.file("wrangler.json")?.async("string"));

		expect(config.vars.WEBSITE_URL).toBe("{WEBSITE_URL}");
		expect(config.vars.DATABASE_URL).toBe("literal-db-url");
		expect(JSON.stringify(config.vars)).not.toContain("super-secret");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

function makeWranglerDir(root: string, wrangler: string): string {
	const workersDir = join(root, "omnibase", "workers");
	mkdirSync(workersDir, { recursive: true });
	writeFileSync(join(workersDir, "wrangler.toml"), wrangler);
	return workersDir;
}

test("assertWorkerDeploySupported rejects cron triggers", async () => {
	const root = mkdtempSync(join(tmpdir(), "omni-worker-"));
	try {
		const workersDir = makeWranglerDir(
			root,
			`name = "api"
main = "src/index.ts"

[triggers]
crons = ["0 * * * *"]
`,
		);

		await expect(
			assertWorkerDeploySupported(workersDir, "api"),
		).rejects.toThrow(
			"Deployment 'api' uses Cron Triggers, which Omnibase doesn't support yet",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("assertWorkerDeploySupported rejects queues", async () => {
	const root = mkdtempSync(join(tmpdir(), "omni-worker-"));
	try {
		const workersDir = makeWranglerDir(
			root,
			`name = "api"
main = "src/index.ts"

[[queues.producers]]
queue = "jobs"
binding = "JOBS"
`,
		);

		await expect(
			assertWorkerDeploySupported(workersDir, "api"),
		).rejects.toThrow(
			"Deployment 'api' uses Queues, which Omnibase doesn't support yet",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("assertWorkerDeploySupported lists every unsupported binding", async () => {
	const root = mkdtempSync(join(tmpdir(), "omni-worker-"));
	try {
		const workersDir = makeWranglerDir(
			root,
			`name = "api"
main = "src/index.ts"

[[kv_namespaces]]
binding = "KV"
id = "x"

[[d1_databases]]
binding = "DB"
database_id = "x"

[durable_objects]
bindings = [{ name = "DO", class_name = "Counter" }]

[[migrations]]
tag = "v1"
new_sqlite_classes = ["Counter"]
`,
		);

		await expect(
			assertWorkerDeploySupported(workersDir, "api"),
		).rejects.toThrow("Deployment 'api' uses D1, Durable Objects, KV, which");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("assertWorkerDeploySupported accepts a plain worker", async () => {
	const root = mkdtempSync(join(tmpdir(), "omni-worker-"));
	try {
		await expect(
			assertWorkerDeploySupported(makeWorkersDir(root), "dashboard"),
		).resolves.toBeUndefined();
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("assertWranglerConfigFilled refuses a var with no value", async () => {
	const dir = mkdtempSync(join(tmpdir(), "omnibase-wrangler-"));
	try {
		writeFileSync(
			join(dir, "wrangler.jsonc"),
			JSON.stringify({
				vars: { KEY: "{UNIT_KEY}", EMPTY: "{UNIT_EMPTY}", TEXT: "Hi {name}" },
			}),
		);
		const check = (secrets: Record<string, string>) =>
			assertWranglerConfigFilled(dir, secrets, { name: "web" }, "main");

		await expect(check({ UNIT_EMPTY: "" })).rejects.toThrow(
			"UNIT_KEY (used in the 'web' wrangler config vars KEY)",
		);
		await expect(
			check({ UNIT_EMPTY: "", UNIT_KEY: "set" }),
		).resolves.toBeUndefined();
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
