import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "./config";
import { connectProject } from "./connect-project";
import type { ManagedHostingClient } from "./managed-local-stripe";

const profile = {
	tenant_id: "tenant-1",
	tenant_name: "Acme",
	key_name: "cli",
	key_prefix: "key",
	api_key: "key",
	managed_hosting_url: "https://api.example.com",
};

let root: string;
let posted: unknown[];
let projects: Array<{ id: string; name: string }>;
let client: ManagedHostingClient;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "omni-connect-"));
	mkdirSync(join(root, "omnibase"));
	writeFileSync(
		join(root, "omnibase", "omnibase.toml"),
		'[[deployments]]\nname = "web"\n',
	);
	posted = [];
	projects = [];
	client = {
		get: async () => ({ data: projects }),
		post: async (url, data) => {
			posted.push([url, data]);
			return { data: { project_id: "project-new" } };
		},
	};
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

test("does nothing when logged out", async () => {
	expect(
		await connectProject(root, { interactive: false, profile: null, client }),
	).toBeNull();
	expect(loadConfig(root).project_id).toBeUndefined();
});

test("creates a project and saves its ID", async () => {
	const connected = await connectProject(root, {
		interactive: true,
		profile,
		client,
		prompts: { inputProjectName: async () => "My app" },
	});

	expect(connected).toEqual({
		project: { id: "project-new", name: "My app" },
		created: true,
	});
	expect(posted).toEqual([["/api/v1/projects/local", { name: "My app" }]]);
	expect(loadConfig(root).project_id).toBe("project-new");
});

test("uses the project you pick", async () => {
	projects = [{ id: "project-old", name: "Old" }];
	const connected = await connectProject(root, {
		interactive: true,
		profile,
		client,
		prompts: { chooseProject: async () => "project-old" },
	});

	expect(connected?.created).toBe(false);
	expect(posted).toEqual([]);
	expect(loadConfig(root).project_id).toBe("project-old");
});
