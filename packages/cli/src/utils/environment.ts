import * as fs from "node:fs";
import * as path from "node:path";
import { select } from "@inquirer/prompts";
import axios from "axios";
import { parse as dotenvParse } from "dotenv";
import {
	LOCAL_DEV_API_URL,
	LOCAL_DEV_SERVICE_KEY,
	loadConfig,
	type OmnibaseConfig,
} from "./config";
import { getActiveProfile } from "./credentials";

export interface EnvironmentConfig {
	name: string;
	omnibaseApiUrl: string;
	omnibaseServiceKey?: string;
	branchId?: string;
	managedHostingApiUrl?: string;
	stripeSecretKey?: string;
	stripePublishableKey?: string;
	stripeWebhookSecret?: string;
	typegenApiUrl?: string;
	profileApiKey?: string;
}

interface BranchSummary {
	id: string;
	name: string;
	slug: string;
	status: string;
	type?: string;
	api_url?: string;
}

export function findOmnibaseRoot(): string {
	let currentDir = process.cwd();

	while (currentDir !== path.parse(currentDir).root) {
		const omnibaseDir = path.join(currentDir, "omnibase");
		if (fs.existsSync(omnibaseDir)) {
			return currentDir;
		}
		currentDir = path.dirname(currentDir);
	}

	throw new Error(
		"Omnibase project not found. Run 'omnibase init' to initialize a project.",
	);
}

export function getProjectName(): string {
	const projectRoot = findOmnibaseRoot();
	return path.basename(projectRoot);
}

export function getAvailableEnvironments(): string[] {
	const envs: string[] = [];
	const root = findOmnibaseRoot();

	const localEnvPath = path.join(root, "omnibase", ".env.local");
	if (fs.existsSync(localEnvPath)) {
		envs.push("local");
	}

	return envs;
}

export async function getCloudBranches(): Promise<string[]> {
	const profile = getActiveProfile();
	if (!profile) return [];

	const config = loadConfig(findOmnibaseRoot());
	if (!config.project_id) return [];

	try {
		const branches = await fetchBranches(config.project_id);
		return branches.map((b) => b.name);
	} catch {
		return [];
	}
}

function getManagedHostingUrl(): string | undefined {
	const profile = getActiveProfile();
	if (profile?.managed_hosting_url) return profile.managed_hosting_url;
	return process.env.MANAGED_HOSTING_API_URL || undefined;
}

function getProfileApiKey(): string | undefined {
	const profile = getActiveProfile();
	return profile?.api_key || undefined;
}

async function fetchBranches(projectId: string): Promise<BranchSummary[]> {
	const baseUrl = getManagedHostingUrl();
	if (!baseUrl)
		throw new Error(
			"No managed hosting URL configured. Login with 'omnibase auth login'.",
		);

	const apiKey = getProfileApiKey();
	const headers: Record<string, string> = {};
	if (apiKey) headers["X-Api-Key"] = apiKey;

	const response = await axios.get(
		`${baseUrl}/api/v1/projects/${projectId}/branches`,
		{ headers },
	);
	const data = response.data;
	if (!Array.isArray(data)) return [];
	return (data as BranchSummary[]).filter(
		(branch) => branch.status === "active" && branch.type !== "local",
	);
}

export function loadLocalEnvironment(
	projectRoot?: string,
	_config?: OmnibaseConfig,
): EnvironmentConfig {
	const root = projectRoot ?? findOmnibaseRoot();

	const envPath = path.join(root, "omnibase", ".env.local");
	const env = fs.existsSync(envPath)
		? dotenvParse(fs.readFileSync(envPath, "utf-8"))
		: {};

	return {
		name: "local",
		omnibaseApiUrl:
			process.env.OMNIBASE_API_URL || env.OMNIBASE_API_URL || LOCAL_DEV_API_URL,
		omnibaseServiceKey:
			process.env.OMNIBASE_SERVICE_KEY ||
			env.OMNIBASE_SERVICE_KEY ||
			LOCAL_DEV_SERVICE_KEY,
		branchId: env.OMNIBASE_BRANCH_ID || env.OMNIBASE_PROJECT_ID,
		managedHostingApiUrl:
			env.MANAGED_HOSTING_API_URL || "https://api.omnibase.tech",
		stripeSecretKey: env.STRIPE_SECRET_KEY,
		stripePublishableKey: env.STRIPE_PUBLISHABLE_KEY,
		stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
		typegenApiUrl: env.TYPEGEN_API_URL,
	};
}

async function loadBranchEnvironment(
	branch: BranchSummary,
	_projectId: string,
): Promise<EnvironmentConfig> {
	const baseUrl = getManagedHostingUrl();
	const apiKey = getProfileApiKey();
	const headers: Record<string, string> = {};
	if (apiKey) headers["X-Api-Key"] = apiKey;

	const apiUrl = branch.api_url || "";
	let serviceKey: string | undefined;

	try {
		const keyResponse = await axios.get(
			`${baseUrl}/api/v1/project_branches/${branch.id}/api-service-key`,
			{ headers },
		);
		const keyData = keyResponse.data?.data ?? keyResponse.data;
		serviceKey = keyData?.api_service_key ?? keyData?.service_key;
	} catch {
		// service key fetch is optional — proceed without it
	}

	return {
		name: branch.name,
		omnibaseApiUrl: apiUrl,
		omnibaseServiceKey: serviceKey,
		branchId: branch.id,
		managedHostingApiUrl: baseUrl,
		profileApiKey: apiKey,
	};
}

export function localNotRunningError(): Error {
	return new Error(
		"The local Omnibase project isn't running.\n  Run `omnibase start` to interact with the local project.",
	);
}

export async function localApiIsReady(
	apiUrl: string,
	timeoutMs = 1_500,
): Promise<boolean> {
	try {
		const res = await fetch(`${apiUrl.replace(/\/+$/, "")}/health/ready`, {
			signal: AbortSignal.timeout(timeoutMs),
		});
		return res.ok;
	} catch {
		return false;
	}
}

export const LOCAL_DEV_POSTGREST_URL = "http://localhost:8001";

export async function localPostgrestIsReady(
	postgrestUrl = LOCAL_DEV_POSTGREST_URL,
	timeoutMs = 1_500,
): Promise<boolean> {
	try {
		const res = await fetch(postgrestUrl, {
			signal: AbortSignal.timeout(timeoutMs),
		});
		return res.ok;
	} catch {
		return false;
	}
}

export async function waitForLocalApiReady(
	apiUrl: string,
	timeoutMs = 30_000,
	intervalMs = 250,
): Promise<boolean> {
	return waitUntil(() => localApiIsReady(apiUrl), timeoutMs, intervalMs);
}

export async function waitForLocalPostgrestReady(
	postgrestUrl = LOCAL_DEV_POSTGREST_URL,
	timeoutMs = 30_000,
	intervalMs = 250,
): Promise<boolean> {
	return waitUntil(
		() => localPostgrestIsReady(postgrestUrl),
		timeoutMs,
		intervalMs,
	);
}

async function waitUntil(
	check: () => Promise<boolean>,
	timeoutMs: number,
	intervalMs: number,
): Promise<boolean> {
	const deadline = Date.now() + timeoutMs;
	while (true) {
		if (await check()) return true;
		const remaining = deadline - Date.now();
		if (remaining <= 0) return false;
		await new Promise((resolve) =>
			setTimeout(resolve, Math.min(intervalMs, remaining)),
		);
	}
}

export async function selectEnvironment(
	envFlag?: string,
): Promise<EnvironmentConfig> {
	const env = await resolveEnvironment(envFlag);
	if (env.name === "local" && !(await localApiIsReady(env.omnibaseApiUrl))) {
		throw localNotRunningError();
	}
	return env;
}

export async function resolveEnvironment(
	envFlag?: string,
): Promise<EnvironmentConfig> {
	const root = findOmnibaseRoot();
	const config = loadConfig(root);
	const profile = getActiveProfile();

	if (envFlag) {
		if (envFlag === "local") {
			const envConfig = loadLocalEnvironment(root, config);
			if (profile) {
				return { ...envConfig, profileApiKey: profile.api_key };
			}
			return envConfig;
		}

		if (config.project_id) {
			const branches = await fetchBranches(config.project_id);
			const match = branches.find(
				(b) => b.name === envFlag || b.slug === envFlag,
			);
			if (match) {
				return loadBranchEnvironment(match, config.project_id);
			}
		}

		throw new Error(`Environment not found: ${envFlag}`);
	}

	let remote: BranchSummary[] = [];

	if (config.project_id) {
		try {
			remote = await fetchBranches(config.project_id);
		} catch (e) {
			const msg = e instanceof Error ? e.message : String(e);
			console.warn(`Warning: could not fetch branches: ${msg}`);
		}
	}

	const hasLocal = fs.existsSync(path.join(root, "omnibase", ".env.local"));

	if (remote.length === 0 && !hasLocal) {
		throw new Error(
			"No environments available. Either set up omnibase/.env.local or connect to Omnibase Cloud with 'omnibase auth login'.",
		);
	}

	const choices: { name: string; value: string }[] = [];

	if (hasLocal && remote.length === 0) {
		choices.push({ name: "local", value: "local" });
	}

	for (const branch of remote) {
		choices.push({ name: branch.name, value: branch.name });
	}

	if (hasLocal && remote.length > 0) {
		choices.push({ name: "local", value: "local" });
	}

	if (!process.stdin.isTTY || !process.stdout.isTTY) {
		throw new Error(
			`Pass the environment with --env. Available: ${choices.map((choice) => choice.name).join(", ")}`,
		);
	}

	const selectedValue = await select({
		message: "Select environment:",
		choices,
	});

	if (selectedValue === "local") {
		const envConfig = loadLocalEnvironment(root, config);
		if (profile) {
			return { ...envConfig, profileApiKey: profile.api_key };
		}
		return envConfig;
	}

	const match = remote.find((b) => b.name === selectedValue);
	if (!match) throw new Error(`Branch '${selectedValue}' not found`);
	if (!config.project_id) {
		throw new Error("project_id is required to load a branch environment");
	}
	return loadBranchEnvironment(match, config.project_id);
}
