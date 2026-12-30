import { randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { input, select } from "@inquirer/prompts";
import axios from "axios";
import { parse as dotenvParse } from "dotenv";
import { unwrapManagedHostingData } from "./api-client";
import { loadConfig, loadSecretsMap, setProjectId } from "./config";
import {
	getActiveProfile,
	loadCredentials,
	type Profile,
	saveCredentials,
} from "./credentials";
import { formatHttpError } from "./errors";
import { localEnvFilePath, upsertLocalEnvFile } from "./local-env";
import {
	managedLocalStateKey,
	setLocalStripeBranchState,
} from "./local-stripe-state";

export const MANAGED_LOCAL_ENV_KEYS = [
	"STRIPE_MANAGED",
	"OMNIBASE_MANAGED",
	"MANAGED_HOSTING_API_URL",
	"MANAGED_BRANCH_ID",
	"INTERNAL_SERVICE_TOKEN",
	"WEBHOOK_RELAY_FORWARD_URL",
	"WEBHOOK_RELAY_FORWARD_TARGETS",
	"WEBHOOK_RELAY_SIGNING_SECRET",
] as const;

export const CREATE_LOCAL_PROJECT_CHOICE = "__create_local_project__";

export interface ManagedHostingClient {
	get(url: string): Promise<{ data: unknown }>;
	post(
		url: string,
		data?: unknown,
		config?: { headers?: Record<string, string> },
	): Promise<{ data: unknown }>;
}

export interface ManagedProject {
	id: string;
	name: string;
	slug?: string;
}

export interface ManagedLocalBranch {
	branchId: string;
	branchName?: string;
	status: string;
	created: boolean;
}

export interface ManagedLocalStripeResult {
	envOverrides: Record<string, string>;
	project: ManagedProject;
	projectCreated: boolean;
	branch: ManagedLocalBranch;
	apiKeyId: string;
	webhookSecretCreated: boolean;
}

export interface ManagedProjectPrompts {
	chooseProject(projects: ManagedProject[]): Promise<string>;
	inputProjectName(defaultName: string): Promise<string>;
}

export const defaultManagedProjectPrompts: ManagedProjectPrompts = {
	chooseProject: async (projects) =>
		(await select({
			message: "Select a project:",
			choices: [
				...projects.map((project) => ({
					name: project.slug
						? `${project.name} (${project.slug})`
						: project.name,
					value: project.id,
				})),
				{
					name: "Create a new project",
					value: CREATE_LOCAL_PROJECT_CHOICE,
				},
			],
		})) as string,
	inputProjectName: (defaultName) =>
		input({ message: "Project name:", default: defaultName }),
};

export interface PrepareManagedLocalStripeOptions {
	interactive: boolean;
	profile?: Profile | null;
	client?: ManagedHostingClient;
	prompts?: Partial<ManagedProjectPrompts>;
	timeoutMs?: number;
	pollIntervalMs?: number;
	now?: () => number;
	sleep?: (ms: number) => Promise<void>;
	env?: NodeJS.ProcessEnv;
}

function isLocalRelaySecret(secret: string): boolean {
	return secret.startsWith("whsec_local_");
}

export function ensureLocalWebhookSecret(
	projectRoot: string,
	env: NodeJS.ProcessEnv = process.env,
): { secret: string; created: boolean } {
	const fromEnv = env.STRIPE_WEBHOOK_SECRET?.trim();
	if (fromEnv && isLocalRelaySecret(fromEnv)) {
		return { secret: fromEnv, created: false };
	}
	const envPath = localEnvFilePath(projectRoot);
	const fileEnv = fs.existsSync(envPath)
		? dotenvParse(fs.readFileSync(envPath, "utf-8"))
		: {};
	const existing = fileEnv.STRIPE_WEBHOOK_SECRET?.trim();
	if (existing && isLocalRelaySecret(existing)) {
		return { secret: existing, created: false };
	}
	const secret = `whsec_local_${randomBytes(24).toString("hex")}`;
	upsertLocalEnvFile(
		projectRoot,
		{ STRIPE_WEBHOOK_SECRET: secret },
		{ env: { ...env, STRIPE_WEBHOOK_SECRET: undefined } },
	);
	return { secret, created: true };
}

function findConfigFiles(dir: string): string[] {
	const files: string[] = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const fullPath = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...findConfigFiles(fullPath));
		} else if (entry.isFile() && entry.name.endsWith(".config.json")) {
			files.push(fullPath);
		}
	}
	return files.sort();
}

export interface WebhookRelayTarget {
	id: string;
	url: string;
	events: string[];
}

export function resolveWebhookDestinations(
	projectRoot: string,
): WebhookRelayTarget[] {
	const stripeDir = path.join(projectRoot, "omnibase", "stripe");
	if (!fs.existsSync(stripeDir) || !fs.statSync(stripeDir).isDirectory()) {
		throw new Error(
			"No Stripe config directory found at omnibase/stripe. Add a webhooks.config.json with a webhooks[].url destination before using local cloud Stripe.",
		);
	}

	const secrets = loadSecretsMap(projectRoot, "local");
	const targets: WebhookRelayTarget[] = [];
	for (const file of findConfigFiles(stripeDir)) {
		let parsed: {
			webhooks?: Array<{ id?: unknown; url?: unknown; events?: unknown }>;
		};
		try {
			parsed = JSON.parse(fs.readFileSync(file, "utf-8"));
		} catch (error) {
			throw new Error(
				`Failed to parse Stripe config ${path.relative(projectRoot, file)}: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
		for (const webhook of parsed.webhooks ?? []) {
			if (typeof webhook.url !== "string" || !webhook.url.trim()) continue;
			const unresolved: string[] = [];
			const expanded = webhook.url.replace(/\$\{([^}]+)\}/g, (match, name) => {
				const value = secrets[name];
				if (!value) {
					unresolved.push(name);
					return match;
				}
				return value;
			});
			if (unresolved.length > 0) {
				throw new Error(
					`Cannot resolve webhook URL variable(s) ${unresolved.join(", ")} in ${path.relative(projectRoot, file)}. Set them in omnibase/.env.local.`,
				);
			}
			let url: URL;
			try {
				url = new URL(expanded);
			} catch {
				throw new Error(
					`Invalid webhook URL ${expanded} in ${path.relative(projectRoot, file)}`,
				);
			}
			if (
				url.hostname === "localhost" ||
				url.hostname === "127.0.0.1" ||
				url.hostname === "[::1]" ||
				url.hostname === "::1"
			) {
				url.hostname = "host.docker.internal";
			}
			const events = Array.isArray(webhook.events)
				? webhook.events.filter(
						(event): event is string =>
							typeof event === "string" && event.length > 0,
					)
				: [];
			targets.push({
				id:
					typeof webhook.id === "string" && webhook.id
						? webhook.id
						: url.toString(),
				url: url.toString(),
				events: events.length > 0 ? events : ["*"],
			});
		}
	}

	if (targets.length === 0) {
		throw new Error(
			"No webhook destination found in omnibase/stripe/*.config.json. Add a webhooks[].url entry before using local cloud Stripe.",
		);
	}
	return targets;
}

function defaultSleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createManagedHostingClientForProfile(
	profile: Profile,
): ManagedHostingClient {
	const headers: Record<string, string> = {
		"Content-Type": "application/json",
	};
	if (profile.tenant_id) headers["X-Tenant-ID"] = profile.tenant_id;
	if (profile.api_key) headers["X-Api-Key"] = profile.api_key;
	return axios.create({
		baseURL: profile.managed_hosting_url.replace(/\/+$/, ""),
		headers,
	}) as unknown as ManagedHostingClient;
}

export function managedHostingUrlForDocker(raw: string): string {
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		throw new Error(`Invalid managed hosting URL: ${raw}`);
	}
	if (url.protocol !== "http:" && url.protocol !== "https:") {
		throw new Error(`Managed hosting URL must use http or https: ${raw}`);
	}
	const host = url.hostname.replace(/^\[|\]$/g, "");
	if (["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(host)) {
		url.hostname = "host.docker.internal";
	}
	return url.toString().replace(/\/+$/, "");
}

function managedError(action: string, error: unknown): Error {
	if (axios.isAxiosError(error) && error.response?.status === 401) {
		return new Error(
			`${action} failed: 401 - Unauthorized. Run 'omnibase auth login' to refresh your profile.`,
		);
	}
	return new Error(`${action} failed: ${formatHttpError(error)}`);
}

async function resolveProfileApiKeyId(
	profile: Profile,
	client: ManagedHostingClient,
): Promise<string> {
	if (profile.api_key_id) return profile.api_key_id;
	let response: { data: unknown };
	try {
		response = await client.post("/api/v1/api-keys/verify", undefined, {
			headers: { Authorization: `Bearer ${profile.api_key}` },
		});
	} catch (error) {
		throw managedError("Verifying API key", error);
	}
	const data = unwrapManagedHostingData<{ api_key_id?: string }>(response.data);
	if (!data?.api_key_id) {
		throw new Error(
			"Managed hosting returned no api_key_id; run 'omnibase auth login' again.",
		);
	}
	const credentials = loadCredentials();
	const active = credentials.profiles[credentials.active_profile];
	if (active && active.api_key === profile.api_key) {
		active.api_key_id = data.api_key_id;
		saveCredentials(credentials);
	}
	profile.api_key_id = data.api_key_id;
	return data.api_key_id;
}

export async function listManagedProjects(
	client: ManagedHostingClient,
): Promise<ManagedProject[]> {
	let response: { data: unknown };
	try {
		response = await client.get("/api/v1/projects");
	} catch (error) {
		throw managedError("Listing projects", error);
	}
	const raw = unwrapManagedHostingData<unknown>(response.data);
	if (!Array.isArray(raw)) {
		throw new Error("Managed hosting returned an invalid projects list");
	}
	const projects: ManagedProject[] = [];
	for (const item of raw) {
		const record = item as Record<string, unknown>;
		if (typeof record?.id !== "string" || typeof record?.name !== "string") {
			continue;
		}
		projects.push({
			id: record.id,
			name: record.name,
			slug: typeof record.slug === "string" ? record.slug : undefined,
		});
	}
	return projects;
}

function defaultProjectName(projectRoot: string): string {
	const name = path.basename(path.resolve(projectRoot));
	return name && name !== "." && name !== path.sep ? name : "local-project";
}

export async function resolveManagedProject(
	projectRoot: string,
	client: ManagedHostingClient,
	options: Pick<PrepareManagedLocalStripeOptions, "interactive" | "prompts">,
): Promise<{ project: ManagedProject; created: boolean }> {
	const config = loadConfig(projectRoot);
	if (config.project_id) {
		return {
			project: { id: config.project_id, name: config.project_id },
			created: false,
		};
	}

	const projects = await listManagedProjects(client);
	const fallbackName = defaultProjectName(projectRoot);
	const prompts: ManagedProjectPrompts = {
		...defaultManagedProjectPrompts,
		...options.prompts,
	};

	if (options.interactive && projects.length > 0) {
		const selected = await prompts.chooseProject(projects);
		if (selected !== CREATE_LOCAL_PROJECT_CHOICE) {
			const found = projects.find((project) => project.id === selected);
			if (!found) throw new Error("Selected project was not found");
			setProjectId(projectRoot, found.id);
			return { project: found, created: false };
		}
	}

	let name = fallbackName;
	if (options.interactive) {
		const entered = (await prompts.inputProjectName(fallbackName)).trim();
		if (entered) name = entered;
	}

	let response: { data: unknown };
	try {
		response = await client.post("/api/v1/projects/local", { name });
	} catch (error) {
		throw managedError("Creating project", error);
	}
	const created = unwrapManagedHostingData<{ project_id?: string }>(
		response.data,
	);
	if (!created?.project_id) {
		throw new Error("Managed hosting returned no project_id");
	}
	setProjectId(projectRoot, created.project_id);
	return {
		project: { id: created.project_id, name },
		created: true,
	};
}

async function ensureManagedLocalBranch(
	client: ManagedHostingClient,
	projectId: string,
	options: PrepareManagedLocalStripeOptions,
): Promise<ManagedLocalBranch> {
	const now = options.now ?? Date.now;
	const sleep = options.sleep ?? defaultSleep;
	const timeoutMs = options.timeoutMs ?? 120_000;
	const pollIntervalMs = options.pollIntervalMs ?? 1_000;
	const deadline = now() + timeoutMs;

	while (true) {
		let response: { data: unknown };
		try {
			response = await client.post(
				`/api/v1/projects/${encodeURIComponent(projectId)}/local-branch`,
			);
		} catch (error) {
			throw managedError("Ensuring local branch", error);
		}
		const data = unwrapManagedHostingData<{
			branch_id?: string;
			name?: string;
			status?: string;
			created?: boolean;
		}>(response.data);
		if (!data?.branch_id) {
			throw new Error("Managed hosting returned no branch_id");
		}
		const status = data.status ?? "active";
		if (status === "active") {
			return {
				branchId: data.branch_id,
				branchName: data.name,
				status,
				created: Boolean(data.created),
			};
		}
		if (status === "pending" || status === "provisioning") {
			if (now() >= deadline) {
				throw new Error(
					`Local branch ${data.branch_id} was not ready within ${Math.round(timeoutMs / 1000)}s (status: ${status})`,
				);
			}
			await sleep(pollIntervalMs);
			continue;
		}
		throw new Error(
			`Local branch ${data.branch_id} is not usable (status: ${status})`,
		);
	}
}

async function fetchManagedLocalSecret(
	client: ManagedHostingClient,
	projectId: string,
): Promise<string> {
	let response: { data: unknown };
	try {
		response = await client.get(
			`/api/v1/projects/${encodeURIComponent(projectId)}/local-secret`,
		);
	} catch (error) {
		throw managedError("Fetching project local secret", error);
	}
	const data = unwrapManagedHostingData<{ local_secret?: string }>(
		response.data,
	);
	const secret = data?.local_secret?.trim();
	if (!secret) {
		throw new Error("Managed hosting returned no project local secret");
	}
	return secret;
}

export async function prepareManagedLocalStripe(
	projectRoot: string,
	options: PrepareManagedLocalStripeOptions,
): Promise<ManagedLocalStripeResult> {
	const profile =
		options.profile === undefined ? getActiveProfile() : options.profile;
	if (!profile?.api_key || !profile.managed_hosting_url) {
		throw new Error("Not logged in. Run 'omnibase auth login' first.");
	}
	const client =
		options.client ?? createManagedHostingClientForProfile(profile);
	const apiKeyId = await resolveProfileApiKeyId(profile, client);
	const { project, created: projectCreated } = await resolveManagedProject(
		projectRoot,
		client,
		options,
	);
	const branch = await ensureManagedLocalBranch(client, project.id, options);
	const secret = await fetchManagedLocalSecret(client, project.id);
	const webhookSecret = ensureLocalWebhookSecret(
		projectRoot,
		options.env ?? process.env,
	);
	const forwardTargets = resolveWebhookDestinations(projectRoot);
	const forwardUrl = forwardTargets[0]?.url ?? "";
	const stateKey = managedLocalStateKey({
		managedHostingUrl: profile.managed_hosting_url,
		projectId: project.id,
		apiKeyId,
	});
	setLocalStripeBranchState(stateKey, {
		branch_id: branch.branchId,
		branch_name: branch.branchName,
	});

	return {
		envOverrides: {
			STRIPE_MANAGED: "true",
			OMNIBASE_MANAGED: "false",
			MANAGED_HOSTING_API_URL: managedHostingUrlForDocker(
				profile.managed_hosting_url,
			),
			MANAGED_BRANCH_ID: branch.branchId,
			INTERNAL_SERVICE_TOKEN: secret,
			WEBHOOK_RELAY_FORWARD_URL: forwardUrl,
			WEBHOOK_RELAY_FORWARD_TARGETS: JSON.stringify(forwardTargets),
			WEBHOOK_RELAY_SIGNING_SECRET: webhookSecret.secret,
		},
		project,
		projectCreated,
		branch,
		apiKeyId,
		webhookSecretCreated: webhookSecret.created,
	};
}
