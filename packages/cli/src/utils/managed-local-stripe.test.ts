import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import * as os from "node:os";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "./config";
import {
	getCredentialsPath,
	type Profile,
	saveCredentials,
} from "./credentials";
import { getLocalStripeBranchState } from "./local-stripe-state";
import {
	CREATE_LOCAL_PROJECT_CHOICE,
	ensureLocalWebhookSecret,
	type ManagedHostingClient,
	type ManagedProject,
	managedHostingUrlForDocker,
	prepareManagedLocalStripe,
} from "./managed-local-stripe";

interface RecordedCall {
	method: "get" | "post";
	url: string;
	data?: unknown;
	headers?: Record<string, string>;
}

class FakeManagedClient implements ManagedHostingClient {
	calls: RecordedCall[] = [];
	projects: ManagedProject[] = [];
	createdProjectId = "project-created-1";
	branchResponses: Array<{ data: unknown }> = [
		{
			data: {
				branch_id: "branch-1",
				name: "local-key1",
				status: "active",
				created: true,
			},
		},
	];
	secret = "sk_local_test_secret";
	verifyData: Record<string, unknown> = {
		api_key_id: "key-from-verify",
		tenant_id: "tenant-1",
	};
	getError?: unknown;
	postError?: unknown;

	async get(url: string): Promise<{ data: unknown }> {
		this.calls.push({ method: "get", url });
		if (this.getError) throw this.getError;
		if (url === "/api/v1/projects") {
			return { data: this.projects };
		}
		if (url.endsWith("/local-secret")) {
			return { data: { local_secret: this.secret } };
		}
		throw new Error(`unexpected GET ${url}`);
	}

	async post(
		url: string,
		data?: unknown,
		config?: { headers?: Record<string, string> },
	): Promise<{ data: unknown }> {
		this.calls.push({
			method: "post",
			url,
			data,
			headers: config?.headers,
		});
		if (this.postError) throw this.postError;
		if (url === "/api/v1/api-keys/verify") {
			return { data: { data: this.verifyData } };
		}
		if (url === "/api/v1/projects/local") {
			return { data: { project_id: this.createdProjectId } };
		}
		if (url.endsWith("/local-branch")) {
			const next = this.branchResponses.shift();
			if (!next) throw new Error("no branch response queued");
			return next;
		}
		throw new Error(`unexpected POST ${url}`);
	}
}

function testProfile(overrides: Partial<Profile> = {}): Profile {
	return {
		tenant_id: "tenant-1",
		tenant_name: "Acme",
		key_name: "Laptop",
		key_prefix: "sk_live_",
		api_key: "sk_live_cli_key",
		api_key_id: "key-1",
		managed_hosting_url: "http://localhost:8003",
		...overrides,
	};
}

describe("managedHostingUrlForDocker", () => {
	test("rewrites loopback hosts to the Docker host gateway", () => {
		expect(managedHostingUrlForDocker("http://localhost:8003")).toBe(
			"http://host.docker.internal:8003",
		);
		expect(managedHostingUrlForDocker("http://127.0.0.1:8003/")).toBe(
			"http://host.docker.internal:8003",
		);
		expect(managedHostingUrlForDocker("https://api.omnibase.tech")).toBe(
			"https://api.omnibase.tech",
		);
	});

	test("rejects invalid URLs", () => {
		expect(() => managedHostingUrlForDocker("not-a-url")).toThrow(
			"Invalid managed hosting URL",
		);
		expect(() => managedHostingUrlForDocker("ftp://localhost:8003")).toThrow(
			"http or https",
		);
	});
});

describe("prepareManagedLocalStripe", () => {
	let home: string;
	let projectRoot: string;
	let homedirSpy: ReturnType<typeof spyOn>;
	beforeEach(() => {
		home = mkdtempSync(join(tmpdir(), "omni-managed-stripe-home-"));
		projectRoot = mkdtempSync(join(tmpdir(), "omni-managed-stripe-project-"));
		mkdirSync(join(projectRoot, "omnibase", "stripe"), { recursive: true });
		writeFileSync(
			join(projectRoot, "omnibase", "omnibase.toml"),
			'# Omnibase\n[[deployments]]\nname = "web"\npath = ".."\nport = 3000\n',
		);
		writeFileSync(
			join(projectRoot, "omnibase", ".env.local"),
			"NEXT_PUBLIC_WEBSITE_URL=http://127.0.0.1:3000\n",
		);
		writeFileSync(
			join(projectRoot, "omnibase", "stripe", "webhooks.config.json"),
			JSON.stringify({
				webhooks: [
					{
						id: "app",
						// biome-ignore lint/suspicious/noTemplateCurlyInString: intentional template string
						url: "${NEXT_PUBLIC_WEBSITE_URL}/api/webhooks/stripe",
						events: ["invoice.paid"],
					},
				],
			}),
		);
		homedirSpy = spyOn(os, "homedir").mockReturnValue(home);
	});
	afterEach(() => {
		homedirSpy.mockRestore();
		rmSync(home, { recursive: true, force: true });
		rmSync(projectRoot, { recursive: true, force: true });
	});

	test("fails before any API call when no profile is configured", async () => {
		const client = new FakeManagedClient();
		await expect(
			prepareManagedLocalStripe(projectRoot, {
				interactive: false,
				profile: null,
				client,
			}),
		).rejects.toThrow("Not logged in");
		expect(client.calls).toHaveLength(0);
	});

	test("reuses configured project, ensures branch, and injects cloud env", async () => {
		writeFileSync(
			join(projectRoot, "omnibase", "omnibase.toml"),
			'project_id = "project-configured"\n[[deployments]]\nname = "web"\n',
		);
		const client = new FakeManagedClient();
		const profile = testProfile();

		const result = await prepareManagedLocalStripe(projectRoot, {
			interactive: false,
			profile,
			client,
		});

		expect(result.project).toEqual({
			id: "project-configured",
			name: "project-configured",
		});
		expect(result.projectCreated).toBe(false);
		expect(result.branch).toEqual({
			branchId: "branch-1",
			branchName: "local-key1",
			status: "active",
			created: true,
		});
		expect(result.envOverrides).toMatchObject({
			STRIPE_MANAGED: "true",
			OMNIBASE_MANAGED: "false",
			MANAGED_HOSTING_API_URL: "http://host.docker.internal:8003",
			MANAGED_BRANCH_ID: "branch-1",
			INTERNAL_SERVICE_TOKEN: "sk_local_test_secret",
			WEBHOOK_RELAY_FORWARD_URL:
				"http://host.docker.internal:3000/api/webhooks/stripe",
		});
		expect(result.envOverrides.WEBHOOK_RELAY_SIGNING_SECRET).toMatch(
			/^whsec_local_/,
		);
		expect(result.webhookSecretCreated).toBe(true);
		expect(
			readFileSync(join(projectRoot, "omnibase", ".env.local"), "utf-8"),
		).toContain(
			`STRIPE_WEBHOOK_SECRET=${result.envOverrides.WEBHOOK_RELAY_SIGNING_SECRET}`,
		);
		expect(client.calls.map((call) => `${call.method} ${call.url}`)).toEqual([
			"post /api/v1/projects/project-configured/local-branch",
			"get /api/v1/projects/project-configured/local-secret",
		]);
	});

	test("resolves every configured webhook destination for relay routing", async () => {
		writeFileSync(
			join(projectRoot, "omnibase", "stripe", "webhooks.config.json"),
			JSON.stringify({
				webhooks: [
					{
						id: "subscriptions",
						url: "http://localhost:8912/stripe/webhook/subscriptions",
						events: ["customer.subscription.*"],
					},
					{
						id: "invoices",
						url: "http://localhost:8911/stripe/webhook/invoices",
						events: ["invoice.*"],
					},
				],
			}),
		);
		const result = await prepareManagedLocalStripe(projectRoot, {
			interactive: false,
			profile: testProfile(),
			client: new FakeManagedClient(),
		});

		expect(result.envOverrides.WEBHOOK_RELAY_FORWARD_URL).toBe(
			"http://host.docker.internal:8912/stripe/webhook/subscriptions",
		);
		expect(
			JSON.parse(result.envOverrides.WEBHOOK_RELAY_FORWARD_TARGETS),
		).toEqual([
			{
				id: "subscriptions",
				url: "http://host.docker.internal:8912/stripe/webhook/subscriptions",
				events: ["customer.subscription.*"],
			},
			{
				id: "invoices",
				url: "http://host.docker.internal:8911/stripe/webhook/invoices",
				events: ["invoice.*"],
			},
		]);
	});

	test("creates a local-only project non-interactively using the directory name", async () => {
		const projectDir = join(projectRoot, "my-local-app");
		mkdirSync(join(projectDir, "omnibase", "stripe"), { recursive: true });
		writeFileSync(
			join(projectDir, "omnibase", "omnibase.toml"),
			'# keep\n[[deployments]]\nname = "web"\n',
		);
		writeFileSync(
			join(projectDir, "omnibase", "stripe", "webhooks.config.json"),
			JSON.stringify({
				webhooks: [
					{ id: "app", url: "http://localhost:3000/api/webhooks/stripe" },
				],
			}),
		);
		const client = new FakeManagedClient();
		client.projects = [];
		const profile = testProfile();

		const result = await prepareManagedLocalStripe(projectDir, {
			interactive: false,
			profile,
			client,
		});

		expect(result.projectCreated).toBe(true);
		expect(result.project).toEqual({
			id: "project-created-1",
			name: "my-local-app",
		});
		expect(loadConfig(projectDir).project_id).toBe("project-created-1");
		expect(
			readFileSync(join(projectDir, "omnibase", "omnibase.toml"), "utf-8"),
		).toContain('project_id = "project-created-1"');
		expect(client.calls[0]).toMatchObject({
			method: "get",
			url: "/api/v1/projects",
		});
		expect(client.calls[1]).toMatchObject({
			method: "post",
			url: "/api/v1/projects/local",
			data: { name: "my-local-app" },
		});
		expect(client.calls[2]).toMatchObject({
			method: "post",
			url: "/api/v1/projects/project-created-1/local-branch",
		});
		expect(client.calls[3]).toMatchObject({
			method: "get",
			url: "/api/v1/projects/project-created-1/local-secret",
		});
		expect(result.branch.branchId).toBe("branch-1");
	});

	test("interactive run selects an existing project", async () => {
		const client = new FakeManagedClient();
		client.projects = [
			{ id: "project-a", name: "Alpha", slug: "alpha" },
			{ id: "project-b", name: "Beta", slug: "beta" },
		];
		let seenProjects: ManagedProject[] = [];
		const result = await prepareManagedLocalStripe(projectRoot, {
			interactive: true,
			profile: testProfile(),
			client,
			prompts: {
				chooseProject: async (projects) => {
					seenProjects = projects;
					return "project-b";
				},
				inputProjectName: async () => {
					throw new Error("should not prompt for project name");
				},
			},
		});

		expect(seenProjects).toEqual(client.projects);
		expect(result.project).toEqual({
			id: "project-b",
			name: "Beta",
			slug: "beta",
		});
		expect(result.projectCreated).toBe(false);
		expect(loadConfig(projectRoot).project_id).toBe("project-b");
		expect(
			client.calls.some((call) => call.url === "/api/v1/projects/local"),
		).toBe(false);
	});

	test("interactive run can choose to create a named local project", async () => {
		const client = new FakeManagedClient();
		client.projects = [{ id: "project-a", name: "Alpha" }];
		let defaultName = "";
		const result = await prepareManagedLocalStripe(projectRoot, {
			interactive: true,
			profile: testProfile(),
			client,
			prompts: {
				chooseProject: async () => CREATE_LOCAL_PROJECT_CHOICE,
				inputProjectName: async (name) => {
					defaultName = name;
					return "My Local Project";
				},
			},
		});

		expect(defaultName).toBe(
			projectRoot.split("/").filter(Boolean).pop() ?? "local-project",
		);
		expect(result.projectCreated).toBe(true);
		expect(
			client.calls.find((call) => call.url === "/api/v1/projects/local")?.data,
		).toEqual({
			name: "My Local Project",
		});
		expect(loadConfig(projectRoot).project_id).toBe("project-created-1");
	});

	test("prompts for and persists a missing profile api_key_id", async () => {
		writeFileSync(
			join(projectRoot, "omnibase", "omnibase.toml"),
			'project_id = "project-configured"\n[[deployments]]\nname = "web"\n',
		);
		const profile = testProfile({ api_key_id: undefined });
		saveCredentials({
			active_profile: "acme-laptop",
			profiles: { "acme-laptop": profile },
		});
		const client = new FakeManagedClient();
		client.verifyData = { api_key_id: "verified-key-id" };

		const result = await prepareManagedLocalStripe(projectRoot, {
			interactive: false,
			profile,
			client,
		});

		expect(result.apiKeyId).toBe("verified-key-id");
		const verifyCall = client.calls.find(
			(call) => call.url === "/api/v1/api-keys/verify",
		);
		expect(verifyCall?.headers?.Authorization).toBe("Bearer sk_live_cli_key");
		const saved = JSON.parse(readFileSync(getCredentialsPath(), "utf-8"));
		expect(saved.profiles["acme-laptop"].api_key_id).toBe("verified-key-id");
		const state = getLocalStripeBranchState(
			"http://localhost:8003|project-configured|verified-key-id",
		);
		expect(state).toEqual({
			branch_id: "branch-1",
			branch_name: "local-key1",
		});
	});

	test("polls while a local branch is provisioning", async () => {
		writeFileSync(
			join(projectRoot, "omnibase", "omnibase.toml"),
			'project_id = "project-configured"\n[[deployments]]\nname = "web"\n',
		);
		const client = new FakeManagedClient();
		client.branchResponses = [
			{
				data: {
					branch_id: "branch-pending",
					name: "local-key1",
					status: "provisioning",
					created: true,
				},
			},
			{
				data: {
					branch_id: "branch-pending",
					name: "local-key1",
					status: "active",
					created: false,
				},
			},
		];
		let time = 0;
		const sleeps: number[] = [];
		const result = await prepareManagedLocalStripe(projectRoot, {
			interactive: false,
			profile: testProfile(),
			client,
			now: () => time,
			sleep: async (ms) => {
				sleeps.push(ms);
				time += ms;
			},
			pollIntervalMs: 500,
		});

		expect(result.branch.branchId).toBe("branch-pending");
		expect(result.branch.status).toBe("active");
		expect(sleeps).toEqual([500]);
		expect(
			client.calls.filter((call) => call.url.endsWith("/local-branch")),
		).toHaveLength(2);
	});

	test("fails when a local branch does not become ready before timeout", async () => {
		writeFileSync(
			join(projectRoot, "omnibase", "omnibase.toml"),
			'project_id = "project-configured"\n[[deployments]]\nname = "web"\n',
		);
		const client = new FakeManagedClient();
		client.branchResponses = Array.from({ length: 10 }, () => ({
			data: {
				branch_id: "branch-stuck",
				name: "local-key1",
				status: "provisioning",
				created: true,
			},
		}));
		let time = 0;
		await expect(
			prepareManagedLocalStripe(projectRoot, {
				interactive: false,
				profile: testProfile(),
				client,
				now: () => time,
				sleep: async (ms) => {
					time += ms;
				},
				timeoutMs: 1_000,
				pollIntervalMs: 500,
			}),
		).rejects.toThrow("was not ready within 1s");
	});

	test("rejects a failed branch status", async () => {
		writeFileSync(
			join(projectRoot, "omnibase", "omnibase.toml"),
			'project_id = "project-configured"\n[[deployments]]\nname = "web"\n',
		);
		const client = new FakeManagedClient();
		client.branchResponses = [
			{
				data: {
					branch_id: "branch-failed",
					status: "failed",
					created: true,
				},
			},
		];
		await expect(
			prepareManagedLocalStripe(projectRoot, {
				interactive: false,
				profile: testProfile(),
				client,
			}),
		).rejects.toThrow("is not usable (status: failed)");
	});

	test("fails when the local secret is missing", async () => {
		writeFileSync(
			join(projectRoot, "omnibase", "omnibase.toml"),
			'project_id = "project-configured"\n[[deployments]]\nname = "web"\n',
		);
		const client = new FakeManagedClient();
		client.secret = "";
		await expect(
			prepareManagedLocalStripe(projectRoot, {
				interactive: false,
				profile: testProfile(),
				client,
			}),
		).rejects.toThrow("no project local secret");
	});

	test("wraps API failures with actionable errors", async () => {
		const client = new FakeManagedClient();
		client.postError = Object.assign(new Error("Request failed"), {
			isAxiosError: true,
			response: {
				status: 403,
				statusText: "Forbidden",
				data: { error: "Missing permission" },
			},
		});
		await expect(
			prepareManagedLocalStripe(projectRoot, {
				interactive: false,
				profile: testProfile(),
				client,
			}),
		).rejects.toThrow("403 - Missing permission");
	});
});

describe("ensureLocalWebhookSecret", () => {
	let projectRoot: string;
	beforeEach(() => {
		projectRoot = mkdtempSync(join(tmpdir(), "omni-local-secret-"));
		mkdirSync(join(projectRoot, "omnibase"), { recursive: true });
	});
	afterEach(() => {
		rmSync(projectRoot, { recursive: true, force: true });
	});

	test("replaces a managed webhook signing secret with a local relay secret", () => {
		writeFileSync(
			join(projectRoot, "omnibase", ".env.local"),
			"STRIPE_WEBHOOK_SECRET=whsec_managed_wrong\n",
		);
		const result = ensureLocalWebhookSecret(projectRoot, {});
		expect(result.created).toBe(true);
		expect(result.secret).toMatch(/^whsec_local_/);
		expect(
			readFileSync(join(projectRoot, "omnibase", ".env.local"), "utf-8"),
		).toContain(`STRIPE_WEBHOOK_SECRET=${result.secret}`);
	});

	test("reuses an existing local relay secret", () => {
		writeFileSync(
			join(projectRoot, "omnibase", ".env.local"),
			"STRIPE_WEBHOOK_SECRET=whsec_local_existing\n",
		);
		const result = ensureLocalWebhookSecret(projectRoot, {});
		expect(result).toEqual({
			secret: "whsec_local_existing",
			created: false,
		});
	});
});
