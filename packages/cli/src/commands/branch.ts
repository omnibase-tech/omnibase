import * as fs from "node:fs";
import * as path from "node:path";
import { confirm, input } from "@inquirer/prompts";
import axios from "axios";
import type { Command } from "commander";
import { createProfileClient } from "../utils/api-client";
import {
	assertAuthWebsite,
	requireAuthWebsiteUrl,
} from "../utils/auth-website";
import { loadConfig, loadSecretsMap } from "../utils/config";
import { connectProject } from "../utils/connect-project";
import { getActiveProfile } from "../utils/credentials";
import { ensureEnvFilesIgnored } from "../utils/env-ignore";
import {
	findOmnibaseRoot,
	getAvailableEnvironments,
} from "../utils/environment";
import { formatHttpError, handleCommandError } from "../utils/errors";
import { upsertEnvFile } from "../utils/local-env";
import { logger } from "../utils/logger";

interface BranchSummary {
	id: string;
	name: string;
	slug?: string;
	status: string;
	type?: string;
	postgres_id?: string | null;
	api_url?: string;
}

interface BranchDetail extends BranchSummary {
	project_id: string;
	postgrest_url?: string;
	error_message?: string;
	moving_to_postgres_id?: string | null;
}

type ProfileClient = ReturnType<typeof createProfileClient>;

const MAIN_BRANCH_NAME = "main";

const LITE_SIZE_ID = "postgres_lite";

const MOVE_TIMEOUT_MS = 40 * 60 * 1000;

const STARTING_BRANCH_STATUSES = new Set(["pending", "provisioning"]);

const GONE_BRANCH_STATUSES = new Set(["deleted", "deleting"]);

const FAILED_BRANCH_STATUSES = new Set([
	"failed",
	"failed_deletion",
	"suspended",
	"deleted",
]);

export function isGoneBranchStatus(status: string): boolean {
	return GONE_BRANCH_STATUSES.has(status);
}

export function isListedCloudBranch(branch: BranchSummary): boolean {
	return branch.status === "active" && branch.type !== "local";
}

export function findLiveBranchByName(
	branches: BranchSummary[],
	name: string,
): BranchSummary | undefined {
	return branches.find(
		(branch) => branch.name === name && !isGoneBranchStatus(branch.status),
	);
}

export function pickLiveBranch(
	branches: BranchSummary[],
	ref: string,
): BranchSummary | undefined {
	const matches = branches.filter(
		(branch) => branch.id === ref || branch.name === ref || branch.slug === ref,
	);
	return (
		matches.find((branch) => !isGoneBranchStatus(branch.status)) ?? matches[0]
	);
}

function resolveProjectId(projectIdFlag?: string): string {
	const root = findOmnibaseRoot();
	const config = loadConfig(root);
	const projectId = projectIdFlag ?? config.project_id;
	if (!projectId) {
		throw new Error(
			"project_id is required. Provide --project-id or set it in omnibase.toml",
		);
	}
	return projectId;
}

async function listProjectBranches(
	api: ProfileClient,
	projectId: string,
	options: { all?: boolean } = {},
): Promise<BranchSummary[]> {
	const response = await api.get(
		`/api/v1/projects/${projectId}/branches${options.all ? "?all=true" : ""}`,
	);
	return Array.isArray(response.data) ? response.data : [];
}

async function getBranchDetail(
	api: ProfileClient,
	branchId: string,
): Promise<BranchDetail> {
	const response = await api.get(`/api/v1/project_branches/${branchId}`);
	return response.data;
}

function isNotFound(error: unknown): boolean {
	return axios.isAxiosError(error) && error.response?.status === 404;
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseSeconds(
	value: string | number | undefined,
	fallback: number,
): number {
	if (value === undefined) return fallback;
	const seconds = Number(value);
	if (!Number.isFinite(seconds) || seconds <= 0) {
		throw new Error(`Invalid timeout: ${value}`);
	}
	return seconds;
}

async function checkBranchHealth(apiUrl: string): Promise<boolean> {
	try {
		const response = await axios.get(
			`${apiUrl.replace(/\/+$/, "")}/health/ready`,
			{ timeout: 10_000, validateStatus: (status) => status === 200 },
		);
		return response.status === 200;
	} catch {
		return false;
	}
}

async function waitForBranchActive(
	api: ProfileClient,
	branchId: string,
	timeoutMs: number,
	quiet: boolean,
): Promise<BranchDetail> {
	const deadline = Date.now() + timeoutMs;
	let lastStatus = "";

	while (Date.now() < deadline) {
		let detail: BranchDetail | undefined;
		try {
			detail = await getBranchDetail(api, branchId);
		} catch (error) {
			if (!isNotFound(error)) throw error;
		}

		if (detail) {
			if (detail.status !== lastStatus) {
				lastStatus = detail.status;
				if (!quiet) logger.info(`Branch status: ${detail.status}`);
			}
			if (detail.status === "active") return detail;
			if (FAILED_BRANCH_STATUSES.has(detail.status)) {
				const message = detail.error_message
					? `${detail.status}: ${detail.error_message}`
					: detail.status;
				throw new Error(`Branch ${detail.name} is ${message}`);
			}
		}

		await sleep(5_000);
	}

	throw new Error(
		`Timed out after ${Math.round(timeoutMs / 1000)}s waiting for branch ${branchId} to become active`,
	);
}

async function waitForBranchHealthy(
	apiUrl: string,
	timeoutMs: number,
	quiet: boolean,
): Promise<void> {
	const deadline = Date.now() + timeoutMs;

	while (Date.now() < deadline) {
		if (await checkBranchHealth(apiUrl)) {
			if (!quiet) logger.succeed(`Branch is healthy at ${apiUrl}`);
			return;
		}
		await sleep(5_000);
	}

	throw new Error(
		`Timed out after ${Math.round(timeoutMs / 1000)}s waiting for ${apiUrl}/health/ready`,
	);
}

async function getApiServiceKey(
	api: ProfileClient,
	branchId: string,
): Promise<string> {
	try {
		const response = await api.get(
			`/api/v1/project_branches/${branchId}/api-service-key`,
		);
		const keyData = response.data?.data ?? response.data;
		const serviceKey = keyData?.api_service_key ?? keyData?.service_key;
		if (!serviceKey) {
			throw new Error("API service key missing from response");
		}
		return serviceKey;
	} catch (error) {
		throw new Error(
			`Failed to load branch API service key: ${formatHttpError(error)}`,
		);
	}
}

export interface BranchEnvInput {
	apiUrl: string;
	serviceKey: string;
	managedHostingUrl: string;
	postgrestUrl?: string | null;
	cookieDomain?: string;
	websiteUrl: string;
}

export function buildBranchEnv(input: BranchEnvInput): Record<string, string> {
	const apiUrl = input.apiUrl.replace(/\/+$/, "");
	const websiteUrl = input.websiteUrl.replace(/\/+$/, "");
	const postgrestUrl = (input.postgrestUrl ?? `${apiUrl}/api/v1/rest`).replace(
		/\/+$/,
		"",
	);

	return {
		NEXT_PUBLIC_WEBSITE_URL: websiteUrl,
		WEBSITE_URL: websiteUrl,
		ALLOWED_RETURN_URLS: websiteUrl,
		NEXT_PUBLIC_OMNIBASE_WORKER_URL: websiteUrl,
		OMNIBASE_API_URL: apiUrl,
		NEXT_PUBLIC_OMNIBASE_API_URL: apiUrl,
		OMNIBASE_POSTGREST_URL: postgrestUrl,
		OMNIBASE_SERVICE_KEY: input.serviceKey,
		MANAGED_HOSTING_API_URL: input.managedHostingUrl,
		NEXT_PUBLIC_MANAGED_HOSTING_API_URL: input.managedHostingUrl,
		OMNIBASE_COOKIE_DOMAIN: input.cookieDomain ?? "",
	};
}

async function resolveBranchEnv(
	api: ProfileClient,
	detail: BranchDetail,
	options: {
		workerDomain?: string;
		cookieDomain?: string;
		dashboardUrl?: string;
	} = {},
): Promise<Record<string, string>> {
	if (!detail.api_url) {
		throw new Error(`Branch '${detail.name}' has no API URL yet`);
	}
	const serviceKey = await getApiServiceKey(api, detail.id);
	const profile = getActiveProfile();
	const managedHostingUrl =
		profile?.managed_hosting_url ?? process.env.MANAGED_HOSTING_API_URL;
	if (!managedHostingUrl) {
		throw new Error(
			"No managed hosting URL configured. Run 'omnibase auth login' or set MANAGED_HOSTING_API_URL.",
		);
	}

	const root = findOmnibaseRoot();
	const workerDomain =
		options.workerDomain ?? process.env.OMNIBASE_WORKER_DOMAIN;
	const websiteUrl =
		options.dashboardUrl ??
		requireAuthWebsiteUrl(loadConfig(root), loadSecretsMap(root, detail.name), {
			envName: detail.name,
			apiUrl: detail.api_url,
			workerDomain,
		});

	return buildBranchEnv({
		apiUrl: detail.api_url,
		postgrestUrl: detail.postgrest_url,
		serviceKey,
		managedHostingUrl,
		cookieDomain: options.cookieDomain ?? process.env.OMNIBASE_COOKIE_DOMAIN,
		websiteUrl,
	});
}

type ManagedPlanPostgres = {
	id: string;
	name: string;
	description?: string;
	included?: boolean;
	rate?: { hourly_cents: number; monthly_cents: number } | null;
};

type ManagedPlanRegion = {
	id: string;
	name: string;
};

type ManagedPlan = {
	id: string;
	name?: string;
	display_name?: string;
	postgres?: ManagedPlanPostgres[];
	regions?: ManagedPlanRegion[];
};

export function findPlanById(
	plans: ManagedPlan[],
	planId: string,
): ManagedPlan | undefined {
	return plans.find((plan) => plan.id === planId);
}

export function findPostgresById(
	plan: ManagedPlan,
	postgresId: string,
): ManagedPlanPostgres | undefined {
	return (plan.postgres ?? []).find((postgres) => postgres.id === postgresId);
}

export function postgresIdForSize(size: string): string {
	return `postgres_${size.toLowerCase().replace(/-/g, "_")}`;
}

export interface BranchDisk {
	size_gb: number;
	max_gb: number;
	used_bytes?: number | null;
	included_gb: number;
	largest_max_gb: number;
	extra_gb_month_cents: number;
}

export function describeSize(size: ManagedPlanPostgres): string {
	if (!size.rate) return size.name;
	const monthly = size.rate.monthly_cents / 100;
	return `${size.name} (about $${Number.isInteger(monthly) ? monthly : monthly.toFixed(2)} a month)`;
}

const LITE_DISK_GB = 1;

export function liteMonthlyCents(
	lite: ManagedPlanPostgres,
	disk: BranchDisk,
): number {
	const extraGb = Math.max(0, disk.size_gb - LITE_DISK_GB);
	return (lite.rate?.monthly_cents ?? 0) + extraGb * disk.extra_gb_month_cents;
}

export function describeLiteMove(
	branchName: string,
	lite: ManagedPlanPostgres,
	disk: BranchDisk,
): string {
	const price = (liteMonthlyCents(lite, disk) / 100).toFixed(2);
	return (
		`${branchName} keeps its ${disk.size_gb} GB disk, and Lite includes ${LITE_DISK_GB} GB, ` +
		`so it costs about $${price} a month. The disk doesn't grow on Lite, and the database allows fewer connections and sleeps when it isn't used.`
	);
}

export function findSize(
	plans: ManagedPlan[],
	size: string,
): ManagedPlanPostgres {
	const sizes = plans.flatMap((plan) => plan.postgres ?? []);
	const match = sizes.find((entry) => entry.id === postgresIdForSize(size));
	if (!match) {
		throw new Error(
			`Size '${size}' doesn't exist. Use one of: ${sizes
				.map((entry) => entry.id.replace(/^postgres_/, ""))
				.join(", ")}`,
		);
	}
	return match;
}

export function moveProgress(
	branch: {
		postgres_id?: string | null;
		moving_to_postgres_id?: string | null;
	},
	targetId: string,
): "moving" | "finishing" | "done" | "undone" {
	const open = Boolean(branch.moving_to_postgres_id);
	if (branch.postgres_id === targetId) return open ? "finishing" : "done";
	return open ? "moving" : "undone";
}

async function waitForMove(
	api: ProfileClient,
	branch: BranchSummary,
	target: ManagedPlanPostgres,
	from = "its previous size",
): Promise<void> {
	logger.start(
		`Moving ${branch.name} to ${target.name}. This takes a few minutes, and carries on if you stop this command...`,
	);
	const deadline = Date.now() + MOVE_TIMEOUT_MS;
	let progress: ReturnType<typeof moveProgress> = "moving";
	while (Date.now() < deadline) {
		const previous = progress;
		progress = moveProgress(await getBranchDetail(api, branch.id), target.id);
		if (progress === "done") {
			logger.succeed(
				previous === "finishing"
					? "Removed the old database"
					: `${branch.name} now runs on ${target.name}`,
			);
			return;
		}
		if (progress === "finishing" && previous !== "finishing") {
			logger.succeed(`${branch.name} now runs on ${target.name}`);
			logger.start(
				"Removing the old database. You can change the size again after this...",
			);
		}
		if (progress === "undone") {
			throw new Error(
				`${branch.name} couldn't be moved to ${target.name}. It still runs on ${from} with all its data. Try again later.`,
			);
		}
		await sleep(5_000);
	}
	if (progress === "finishing") {
		logger.succeed(
			"The old database is still being removed. You can change the size again once it's gone",
		);
		return;
	}
	throw new Error(
		`${branch.name} is still moving to ${target.name}. Run the same command again later to check on it.`,
	);
}

export function parseDiskMax(value: string): number {
	const size = Number(value);
	if (!Number.isInteger(size) || size <= 0) {
		throw new Error("--max must be a whole number of GB, like 50.");
	}
	return size;
}

export function describeDisk(disk: BranchDisk): string[] {
	const used =
		disk.used_bytes == null
			? "not measured yet"
			: `${(disk.used_bytes / 1024 ** 3).toFixed(2)} GB`;
	return [
		`Used: ${used}`,
		`Size: ${disk.size_gb} GB (${disk.included_gb} GB included)`,
		`Maximum: ${disk.max_gb} GB (up to ${disk.largest_max_gb} GB)`,
		`Extra disk: $${(disk.extra_gb_month_cents / 100).toFixed(2)} per GB a month`,
	];
}

export function newBranchSteps(root: string): string[] {
	const needsInstall =
		fs.existsSync(path.join(root, "package.json")) &&
		!fs.existsSync(path.join(root, "node_modules"));
	return [
		"  omnibase sync",
		...(needsInstall ? ["  bun install"] : []),
		"  omnibase workers deploy",
	];
}

export interface NewBranchPlan {
	name?: string;
	existing?: BranchSummary;
}

export function planNewBranch(
	branches: BranchSummary[],
	requested?: string,
): NewBranchPlan {
	const cloud = branches.filter((branch) => branch.type !== "local");
	const main = findLiveBranchByName(cloud, MAIN_BRANCH_NAME);
	if (!main) {
		if (requested && requested !== MAIN_BRANCH_NAME) {
			throw new Error(
				`This project has no cloud branch yet, and the first one is always called '${MAIN_BRANCH_NAME}'. ` +
					`Run 'omnibase branch new' first, then create '${requested}'.`,
			);
		}
		return { name: MAIN_BRANCH_NAME };
	}
	if (
		STARTING_BRANCH_STATUSES.has(main.status) &&
		(!requested || requested === MAIN_BRANCH_NAME)
	) {
		return { name: MAIN_BRANCH_NAME, existing: main };
	}
	return { name: requested };
}

async function resolveNewBranchProject(
	root: string,
	projectIdFlag: string | undefined,
	interactive: boolean,
): Promise<string> {
	if (projectIdFlag) return projectIdFlag;
	const connected = await connectProject(root, { interactive });
	if (!connected) {
		throw new Error("Not logged in. Run 'omnibase auth login' first.");
	}
	if (connected.created) {
		logger.succeed(`Created project ${connected.project.name}`);
	}
	return connected.project.id;
}

async function branchNew(options: {
	projectId?: string;
	name?: string;
	size: string;
	wait?: boolean;
	timeout?: string;
	healthTimeout?: string;
}): Promise<void> {
	const root = findOmnibaseRoot();
	const api = createProfileClient();
	const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
	const timeoutMs = parseSeconds(options.timeout, 1800) * 1000;
	const healthTimeoutMs = parseSeconds(options.healthTimeout, 600) * 1000;
	if (options.wait !== false) {
		const envName = options.name ?? MAIN_BRANCH_NAME;
		assertAuthWebsite(loadConfig(root), loadSecretsMap(root, envName), envName);
	}

	const projectId = await resolveNewBranchProject(
		root,
		options.projectId,
		interactive,
	);
	const plan = planNewBranch(
		await listProjectBranches(api, projectId, { all: true }),
		options.name,
	);
	if (!plan.name && !interactive) {
		throw new Error("Pass a branch name with --name.");
	}
	const branchName =
		plan.name ?? (await input({ message: "Branch name:", default: "dev" }));

	let branchId = plan.existing?.id;
	if (branchId) {
		logger.info(`Branch '${branchName}' is already being created`);
	} else {
		logger.start(`Creating branch '${branchName}'...`);
		const response = await api.post("/api/v1/project_branches", {
			project_id: projectId,
			branch_name: branchName,
			postgres_id: postgresIdForSize(options.size),
		});
		const createdId: string = response.data.branch_id;
		branchId = createdId;
		logger.succeed(`Creating branch '${branchName}' (${createdId})`);
	}

	if (options.wait === false) {
		logger.newline();
		logger.log("Next steps, once it is ready:");
		logger.log(
			`  omnibase branch env ${branchName} --output omnibase/.env.${branchName}`,
		);
		logger.log("  omnibase sync");
		return;
	}

	logger.info("Waiting for it to be ready. This can take a few minutes.");
	const detail = await waitForBranchActive(api, branchId, timeoutMs, false);
	if (!detail.api_url) {
		throw new Error(`Branch ${detail.name} is active but has no API URL`);
	}

	const envPath = path.join(root, "omnibase", `.env.${detail.name}`);
	ensureEnvFilesIgnored(root);
	fs.mkdirSync(path.dirname(envPath), { recursive: true });
	upsertEnvFile(envPath, await resolveBranchEnv(api, detail), { env: {} });
	logger.succeed(`Saved its settings to ${path.relative(root, envPath)}`);

	await waitForBranchHealthy(detail.api_url, healthTimeoutMs, false).catch(
		() => {
			throw new Error(
				`${detail.name} is created, but it hasn't started yet. Wait until ${detail.api_url}/health/ready opens, then run:\n${newBranchSteps(root).join("\n")}`,
			);
		},
	);

	logger.newline();
	logger.log("Next steps:");
	for (const step of newBranchSteps(root)) logger.log(step);
}

async function branchList(projectIdFlag?: string): Promise<void> {
	const root = findOmnibaseRoot();
	const config = loadConfig(root);
	const projectId = projectIdFlag ?? config.project_id;

	const localEnvs = getAvailableEnvironments();
	if (localEnvs.length > 0) {
		logger.log("Local:");
		for (const env of localEnvs) logger.log(`  - ${env}`);
	}

	if (!projectId) {
		if (localEnvs.length === 0) logger.warn("No environments found.");
		logger.log(
			"Set project_id in omnibase.toml to list cloud branches, or connect with 'omnibase auth login'.",
		);
		return;
	}

	if (!getActiveProfile()) {
		if (localEnvs.length === 0) logger.warn("No environments found.");
		logger.log(
			"Connect to Omnibase Cloud with 'omnibase auth login' to list branches.",
		);
		return;
	}

	logger.start("Fetching branches...");

	try {
		const api = createProfileClient();
		const branches = (await listProjectBranches(api, projectId)).filter(
			isListedCloudBranch,
		);

		logger.succeed(`Found ${branches.length} branch(es)`);

		if (branches.length === 0) return;

		if (localEnvs.length > 0) logger.newline();
		logger.log("Cloud:");
		for (const b of branches) {
			const statusIcon =
				b.status === "active" ? "✓" : b.status === "provisioning" ? "…" : "✗";
			logger.log(` ${statusIcon} ${b.name} (${b.slug}) — ${b.status}`);
			if (b.api_url) logger.log(`      URL: ${b.api_url}`);
		}
	} catch (error) {
		logger.fail("Failed to fetch branches");
		throw new Error(formatHttpError(error));
	}
}

async function branchEnsure(
	branchName: string,
	options: {
		projectId?: string;
		size: string;
		wait?: boolean;
		timeout?: string;
		healthTimeout?: string;
		json?: boolean;
	},
): Promise<void> {
	const api = createProfileClient();
	const projectId = resolveProjectId(options.projectId);
	const quiet = Boolean(options.json);

	if (!quiet) logger.start(`Resolving branch '${branchName}'...`);

	const branches = await listProjectBranches(api, projectId);
	let branch = findLiveBranchByName(branches, branchName);

	if (branch) {
		if (!quiet)
			logger.succeed(`Reusing branch '${branch.name}' (${branch.id})`);
	} else {
		if (!quiet) logger.start(`Creating branch '${branchName}'...`);
		const response = await api.post("/api/v1/project_branches", {
			project_id: projectId,
			branch_name: branchName,
			postgres_id: postgresIdForSize(options.size),
		});
		branch = {
			id: response.data.branch_id,
			name: branchName,
			slug: "",
			status: response.data.status ?? "provisioning",
		};
		if (!quiet) logger.succeed(`Branch '${branchName}' provisioning started`);
	}

	let detail: BranchDetail = {
		...branch,
		project_id: projectId,
	};

	if (options.wait !== false) {
		const timeoutMs = parseSeconds(options.timeout, 1800) * 1000;
		const healthTimeoutMs = parseSeconds(options.healthTimeout, 600) * 1000;
		detail = await waitForBranchActive(api, branch.id, timeoutMs, quiet);
		if (!detail.api_url) {
			throw new Error(`Branch ${detail.name} is active but has no API URL`);
		}
		await waitForBranchHealthy(detail.api_url, healthTimeoutMs, quiet);
	}

	if (options.json) {
		logger.log(
			JSON.stringify({
				id: detail.id,
				name: detail.name,
				slug: detail.slug,
				status: detail.status,
				project_id: detail.project_id,
				api_url: detail.api_url ?? null,
				postgrest_url: detail.postgrest_url ?? null,
			}),
		);
		return;
	}

	logger.log("");
	logger.log(`Branch: ${detail.name} (${detail.id})`);
	logger.log(`Status: ${detail.status}`);
	if (detail.api_url) logger.log(`API URL: ${detail.api_url}`);
	logger.log("");
	logger.log(`Next steps:`);
	logger.log(
		`   omnibase branch env ${detail.name} --output omnibase/.env.${detail.name}`,
	);
	logger.log(`   omnibase sync all --env ${detail.name}`);
	logger.log(`   omnibase workers deploy --all --env ${detail.name}`);
}

async function branchEnv(
	branchRef: string,
	options: {
		projectId?: string;
		workerDomain?: string;
		cookieDomain?: string;
		dashboardUrl?: string;
		output?: string;
	},
): Promise<void> {
	const api = createProfileClient();
	const projectId = resolveProjectId(options.projectId);

	logger.start(`Resolving branch '${branchRef}'...`);
	const branches = await listProjectBranches(api, projectId);
	const branch = pickLiveBranch(branches, branchRef);
	if (!branch || isGoneBranchStatus(branch.status)) {
		throw new Error(`Branch '${branchRef}' not found in project ${projectId}`);
	}

	const detail = await getBranchDetail(api, branch.id);
	if (!detail.api_url) {
		throw new Error(`Branch '${branchRef}' has no API URL yet`);
	}

	const env = await resolveBranchEnv(api, detail, options);
	const content = `${Object.entries(env)
		.map(([key, value]) => `${key}=${value}`)
		.join("\n")}\n`;

	if (options.output) {
		const target = path.resolve(options.output);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, content, { mode: 0o600 });
		logger.succeed(`Wrote branch environment to ${target}`);
		return;
	}

	logger.succeed(`Resolved to ${detail.name} (${detail.id})`);
	logger.log(content.trimEnd());
}

export async function resolveCloudBranch(
	api: ProfileClient,
	branchRef: string,
	projectIdFlag?: string,
): Promise<BranchSummary> {
	const projectId = resolveProjectId(projectIdFlag);
	const branches = (await listProjectBranches(api, projectId)).filter(
		(branch) => branch.type !== "local",
	);
	const branch = pickLiveBranch(branches, branchRef);
	if (!branch || isGoneBranchStatus(branch.status)) {
		throw new Error(`Branch '${branchRef}' not found in project ${projectId}`);
	}
	return branch;
}

async function branchResize(
	branchRef: string,
	size: string,
	options: { projectId?: string; yes?: boolean },
): Promise<void> {
	const api = createProfileClient();
	const branch = await resolveCloudBranch(api, branchRef, options.projectId);
	const response = await api.get("/api/v1/projects/plans");
	const plans: ManagedPlan[] = response.data?.tiers ?? [];
	const target = findSize(plans, size);

	if (branch.postgres_id === target.id) {
		logger.succeed(`${branch.name} is already ${target.name}`);
		return;
	}
	const detail = await getBranchDetail(api, branch.id);
	if (detail.moving_to_postgres_id === target.id) {
		await waitForMove(api, branch, target);
		return;
	}
	const current = plans
		.flatMap((plan) => plan.postgres ?? [])
		.find((entry) => entry.id === branch.postgres_id);

	let targetLabel = describeSize(target);
	if (target.id === LITE_SIZE_ID) {
		const { data: disk } = await api.get<BranchDisk>(
			`/api/v1/project_branches/${branch.id}/disk`,
		);
		logger.log(describeLiteMove(branch.name, target, disk));
		targetLabel = `${target.name} (about $${(liteMonthlyCents(target, disk) / 100).toFixed(2)} a month)`;
	}

	if (!options.yes) {
		if (!process.stdin.isTTY || !process.stdout.isTTY) {
			throw new Error("Pass --yes to change a branch's size without a prompt.");
		}
		const from = current ? ` from ${describeSize(current)}` : "";
		const accepted = await confirm({
			message: `Change ${branch.name}${from} to ${targetLabel}? Its database is unavailable for a few seconds.`,
			default: false,
		});
		if (!accepted) {
			logger.log("Nothing was changed.");
			return;
		}
	}

	logger.start(`Changing ${branch.name} to ${target.name}...`);
	const changed = await api.put(`/api/v1/project_branches/${branch.id}/size`, {
		postgres_id: target.id,
	});
	if (changed.data?.moving) {
		await waitForMove(api, branch, target, current?.name);
		return;
	}
	logger.succeed(
		`Changing ${branch.name} to ${target.name}. Its database restarts in the background.`,
	);
}

async function branchDisk(
	branchRef: string,
	options: { projectId?: string; max?: string },
): Promise<void> {
	const max = options.max === undefined ? undefined : parseDiskMax(options.max);
	const api = createProfileClient();
	const branch = await resolveCloudBranch(api, branchRef, options.projectId);
	const url = `/api/v1/project_branches/${branch.id}/disk`;
	const response =
		max === undefined
			? await api.get<BranchDisk>(url)
			: await api.put<BranchDisk>(url, { max_gb: max });
	if (max !== undefined) {
		logger.succeed(`${branch.name} can now grow to ${response.data.max_gb} GB`);
	}
	for (const line of describeDisk(response.data)) logger.log(line);
}

async function branchDelete(
	branchRef: string,
	projectIdFlag?: string,
	options: { ifExists?: boolean } = {},
): Promise<void> {
	const api = createProfileClient();
	const projectId = resolveProjectId(projectIdFlag);

	logger.start(`Resolving branch '${branchRef}'...`);

	const branches = await listProjectBranches(api, projectId);
	const match = pickLiveBranch(branches, branchRef);

	if (!match) {
		if (options.ifExists) {
			logger.succeed(`Branch '${branchRef}' does not exist`);
			return;
		}
		logger.fail(`Branch '${branchRef}' not found`);
		throw new Error(`Branch '${branchRef}' not found in project ${projectId}`);
	}

	if (isGoneBranchStatus(match.status)) {
		if (options.ifExists) {
			logger.succeed(`Branch '${branchRef}' is already ${match.status}`);
			return;
		}
		logger.fail(`Branch '${branchRef}' is already ${match.status}`);
		throw new Error(`Branch '${branchRef}' is already ${match.status}`);
	}

	logger.succeed(`Resolved to ${match.name} (${match.id})`);
	logger.start(`Deprovisioning branch '${branchRef}'...`);

	try {
		await api.delete(`/api/v1/project_branches/${match.id}`);
		logger.succeed(`Branch '${branchRef}' deprovisioning started`);
	} catch (error) {
		logger.fail("Failed to deprovision branch");
		throw new Error(formatHttpError(error));
	}
}

export function addBranchCommands(program: Command): void {
	const branch = program
		.command("branch")
		.summary("Manage project branches")
		.description(
			"Provision, list, and deprovision project branches.\n\n" +
				"Each branch is an isolated environment with its own database, API, " +
				"permissions, and workers. Use `new` to provision one, then reference " +
				"it with `--env <branch>` on other commands.",
		);

	branch
		.command("new")
		.summary("Create a new project branch")
		.description(
			"Provision a new branch (environment) for the project.\n\n" +
				"The project ID comes from `--project-id` or the `project_id` in " +
				"omnibase.toml. If neither is set, you can create a project or pick one " +
				"you already have.\n\n" +
				"A project's first cloud branch is always called `main`, so `--name` " +
				"isn't needed for it.\n\n" +
				"Branches run on Lite unless you pass `--size`. Scale and Dedicated " +
				"need the pay as you go plan.\n\n" +
				"The command saves the branch's URLs and service key to the gitignored " +
				"`omnibase/.env.<branch>` file, then waits until it answers. If that " +
				"takes too long, the file is kept and it says what to run next. Use " +
				"`--no-wait` to return as soon as it starts.\n\n" +
				"After: run `omnibase sync`, and use `--env <branch>` to choose the " +
				"branch on other commands.\n\n" +
				"```bash\n" +
				"omnibase branch new\n" +
				"omnibase branch new --name staging\n" +
				"omnibase branch new --project-id proj_123 --name dev\n" +
				"omnibase branch new --name staging --size dedicated_s\n" +
				"```",
		)
		.option("--project-id <id>", "Project ID")
		.option("--name <name>", "Branch name")
		.option(
			"--size <size>",
			"Branch size: lite, scale_s, scale_m, scale_l, dedicated_s, dedicated_m, or dedicated_l",
			"lite",
		)
		.option("--no-wait", "Return immediately after provisioning starts")
		.option("--timeout <seconds>", "Provisioning timeout in seconds", "1800")
		.option(
			"--health-timeout <seconds>",
			"Health check timeout in seconds",
			"600",
		)
		.action(async (cmdOptions) => {
			try {
				await branchNew(cmdOptions);
			} catch (error) {
				await handleCommandError(error);
			}
		});

	branch
		.command("ensure <branch>")
		.summary("Provision a branch if it does not exist and wait for it")
		.description(
			"Idempotently provision a branch and wait until it is active and its " +
				"API reports ready.\n\n" +
				"An existing live branch with the same name is reused, so this is safe " +
				"to run on every CI job.\n\n" +
				"`--size` is only used when the branch is created. It doesn't change " +
				"a branch that already exists.\n\n" +
				"With `--json`, prints a single JSON object instead of log output. Use " +
				"`--no-wait` to return as soon as provisioning starts.\n\n" +
				"```bash\n" +
				"omnibase branch ensure pr-123\n" +
				"omnibase branch ensure pr-123 --json\n" +
				"```",
		)
		.option("--project-id <id>", "Project ID")
		.option(
			"--size <size>",
			"Branch size: lite, scale_s, scale_m, scale_l, dedicated_s, dedicated_m, or dedicated_l",
			"lite",
		)
		.option("--no-wait", "Return immediately after provisioning starts")
		.option("--timeout <seconds>", "Provisioning timeout in seconds", "1800")
		.option(
			"--health-timeout <seconds>",
			"Health check timeout in seconds",
			"600",
		)
		.option("--json", "Print the resolved branch as JSON")
		.action(async (branchName, cmdOptions) => {
			try {
				await branchEnsure(branchName, cmdOptions);
			} catch (error) {
				await handleCommandError(error);
			}
		});

	branch
		.command("env <branch>")
		.summary("Export branch URLs and keys as environment variables")
		.description(
			"Resolve a branch's API URL, PostgREST URL, service key, and website " +
				"URL, then write them as dotenv content. The website URL comes from " +
				"`AUTH_WEBSITE_URL` if you set it, or from the `[[deployments]]` entry " +
				"with `auth = true`. `--dashboard-url` overrides both.\n\n" +
				"Use `--output` to write a gitignored `omnibase/.env.<branch>` file " +
				"before `omnibase sync` or `omnibase workers deploy`.\n\n" +
				"```bash\n" +
				"omnibase branch env pr-123 --output omnibase/.env.pr-123\n" +
				"omnibase branch env pr-123\n" +
				"```",
		)
		.option("--project-id <id>", "Project ID")
		.option(
			"--worker-domain <domain>",
			"Workers domain",
			"omnibase-workers.app",
		)
		.option(
			"--cookie-domain <domain>",
			"Share the session cookie with every subdomain of a domain you own",
		)
		.option("--dashboard-url <url>", "Override the dashboard URL")
		.option("--output <path>", "Write dotenv output to a file")
		.action(async (branchRef, cmdOptions) => {
			try {
				await branchEnv(branchRef, cmdOptions);
			} catch (error) {
				await handleCommandError(error);
			}
		});

	branch
		.command("list")
		.summary("List local environments and active cloud branches")
		.description(
			"List local environments from `omnibase/.env.local` and the project's " +
				"active, non-local cloud branches with their status and API URL when a " +
				"profile and `project_id` are configured. Local, provisioning, failed, " +
				"suspended, deleting, deleted, and failed-deletion branches are hidden.\n\n" +
				"Before: `project_id` must be set in omnibase.toml (or passed with " +
				"`--project-id`) and a profile must be configured to show cloud " +
				"branches; local environments are always shown.\n\n" +
				"```bash\n" +
				"omnibase branch list\n" +
				"omnibase branch list --project-id proj_123\n" +
				"```",
		)
		.option("--project-id <id>", "Project ID")
		.action(async (cmdOptions) => {
			try {
				await branchList(cmdOptions.projectId);
			} catch (error) {
				await handleCommandError(error);
			}
		});

	branch
		.command("resize <branch> <size>")
		.summary("Change a branch's size")
		.description(
			"Move a branch to a different size. You're shown the price and asked to " +
				"confirm. `--yes` skips that, which scripts need.\n\n" +
				"Sizes are `lite`, `scale_s`, `scale_m`, `scale_l`, `dedicated_s`, " +
				"`dedicated_m`, and `dedicated_l`. The database is unavailable for a " +
				"few seconds.\n\n" +
				"Moving to or from `lite` copies the database to a new disk first, which " +
				"takes a few minutes, and keeps its data and connection details. A " +
				"branch that moves to `lite` keeps its disk size, and you pay for disk " +
				"above 1 GB. The disk doesn't grow while the branch is on Lite.\n\n" +
				"Scale and Dedicated need the pay as you go plan, and your API key " +
				"needs the Update Branch Plan permission.\n\n" +
				"```bash\n" +
				"omnibase branch resize main scale_m\n" +
				"omnibase branch resize staging dedicated_s --yes\n" +
				"omnibase branch resize staging lite\n" +
				"```",
		)
		.option("--project-id <id>", "Project ID")
		.option("--yes", "Change the size without asking")
		.action(async (branchRef, size, cmdOptions) => {
			try {
				await branchResize(branchRef, size, cmdOptions);
			} catch (error) {
				await handleCommandError(error);
			}
		});

	branch
		.command("disk <branch>")
		.summary("Show or limit a branch's database disk")
		.description(
			"Show how much disk a branch's database uses, and how far it can " +
				"grow.\n\n" +
				"Scale and Dedicated disks grow by themselves as they fill up, and you " +
				"pay for what's above the included size. Use `--max` to set the most " +
				"they can grow to. Lite disks have a fixed size.\n\n" +
				"```bash\n" +
				"omnibase branch disk main\n" +
				"omnibase branch disk main --max 50\n" +
				"```",
		)
		.option("--project-id <id>", "Project ID")
		.option("--max <gb>", "The most the disk can grow to, in GB")
		.action(async (branchRef, cmdOptions) => {
			try {
				await branchDisk(branchRef, cmdOptions);
			} catch (error) {
				await handleCommandError(error);
			}
		});

	branch
		.command("rm <branch>")
		.summary("Delete a project branch")
		.description(
			"Delete a branch by name, slug, or ID. The branch is resolved against " +
				"the project's branch list, then deprovisioning is started.\n\n" +
				"This is destructive — the branch's database, workers, and services are " +
				"deprovisioned. `--if-exists` makes a missing or already deleted branch " +
				"a no-op, which is useful in cleanup jobs.\n\n" +
				"```bash\n" +
				"omnibase branch rm staging\n" +
				"omnibase branch rm pr-123 --if-exists\n" +
				"omnibase branch rm br_123 --project-id proj_123\n" +
				"```",
		)
		.option("--project-id <id>", "Project ID")
		.option("--if-exists", "Do not fail if the branch is missing or deleted")
		.action(async (branchRef, cmdOptions) => {
			try {
				await branchDelete(branchRef, cmdOptions.projectId, {
					ifExists: cmdOptions.ifExists,
				});
			} catch (error) {
				await handleCommandError(error);
			}
		});
}
