import * as fs from "node:fs";
import * as path from "node:path";
import { parse as dotenvParse } from "dotenv";
import * as TOML from "smol-toml";
import { writeFileAtomic } from "./atomic-file";
import { authEnvFromConfig } from "./auth-env";
import { withAuthWebsiteUrl } from "./auth-website";
import { logger } from "./logger";

export interface DeploymentConfig {
	name: string;
	path?: string;
	port?: number;
	auth?: boolean;
}

export type AuthConfig = Record<string, unknown>;

export const LOCAL_STRIPE_MODES = ["cloud", "self-managed"] as const;
export type LocalStripeMode = (typeof LOCAL_STRIPE_MODES)[number];

export interface LocalStripeConfig {
	mode?: LocalStripeMode;
	[key: string]: unknown;
}

/**
 * Local-development-only config. Never sent to the cloud — Stripe lives here,
 * since managed hosting owns Stripe env via the Connect account it provisions
 * per branch.
 */
export interface LocalConfig {
	stripe?: LocalStripeConfig;
	[key: string]: unknown;
}

export interface PostgrestConfig {
	schemas?: string[];
}

export interface OmnibaseConfig {
	project_id?: string;
	deployments: DeploymentConfig[];
	auth?: AuthConfig;
	postgrest?: PostgrestConfig;
	local?: LocalConfig;
	env?: Record<string, string>;
	versions?: Record<string, string>;
	[key: string]: unknown;
}

export const VERSION_SERVICES = [
	"auth",
	"api",
	"perm",
	"postgrest",
	"postgres",
] as const;

export const LOCAL_DEV_SECRET_DEFAULTS: Record<string, string> = {
	COOKIE_SECRET: "PLEASE-CHANGE-ME-I-AM-VERY-INSECURE",
	CIPHER_SECRET: "32-LONG-SECRET-NOT-SECURE-AT-ALL",
};

export const LOCAL_DEV_API_URL = "http://localhost:8080";
export const LOCAL_DEV_SERVICE_KEY = "VERY_SECRET_KEY";

export function assertValidVersions(versions: Record<string, string>): void {
	for (const [svc, ver] of Object.entries(versions)) {
		if (!VERSION_SERVICES.includes(svc as (typeof VERSION_SERVICES)[number])) {
			throw new Error(
				`[versions] key '${svc}' is not allowed. Use ${VERSION_SERVICES.join(", ")}.`,
			);
		}
		if (/[/:@]/.test(ver)) {
			throw new Error(
				`[versions] '${svc}' spec '${ver}' must be a tag, not an image reference.`,
			);
		}
	}
}

export function findConfigFile(projectRoot: string): string | null {
	const omnibaseDir = path.join(projectRoot, "omnibase");
	const candidates = [
		"omnibase.toml",
		"omnibase.jsonc",
		"omnibase.json",
		"omnibase.yaml",
		"omnibase.yml",
	];
	for (const name of candidates) {
		const p = path.join(omnibaseDir, name);
		if (fs.existsSync(p)) return p;
	}
	return null;
}

export function parseConfigFile(filePath: string): Record<string, unknown> {
	const ext = path.extname(filePath);
	const content = fs.readFileSync(filePath, "utf-8");

	if (ext === ".toml") {
		return TOML.parse(content) as Record<string, unknown>;
	}

	if (ext === ".jsonc") {
		const noComments = content
			.replace(
				/\\"|"(?:\\"|[^"])*"|(\/\/[^\n\r]*|\/\*[\s\S]*?\*\/)/g,
				(m, comment) => (comment ? "" : m),
			)
			.replace(/,(\s*[}\]])/g, "$1");
		return JSON.parse(noComments);
	}

	if (ext === ".json") {
		return JSON.parse(content);
	}

	if (ext === ".yaml" || ext === ".yml") {
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		const { load } = require("js-yaml");
		return load(content) as Record<string, unknown>;
	}

	throw new Error(`Unsupported config file format: ${ext}`);
}

function loadEnvFile(pathToEnv: string): Record<string, string> {
	if (!fs.existsSync(pathToEnv)) return {};
	return dotenvParse(fs.readFileSync(pathToEnv, "utf-8"));
}

export function loadSecretsMap(
	projectRoot: string,
	envName?: string,
): Record<string, string> {
	const secrets: Record<string, string> = {};

	for (const key of Object.keys(process.env)) {
		const val = process.env[key];
		if (val !== undefined) {
			secrets[key] = val;
		}
	}

	if (envName && envName !== "local") {
		const branchEnv = loadEnvFile(
			path.join(projectRoot, "omnibase", `.env.${envName}`),
		);
		for (const [k, v] of Object.entries(branchEnv)) {
			if (!(k in secrets)) secrets[k] = v;
		}
	} else {
		const defaultLocal = loadEnvFile(
			path.join(projectRoot, "omnibase", ".env.local"),
		);
		for (const [k, v] of Object.entries(defaultLocal)) {
			if (!(k in secrets)) secrets[k] = v;
		}
		for (const [key, value] of Object.entries(LOCAL_DEV_SECRET_DEFAULTS)) {
			if (!secrets[key]) secrets[key] = value;
		}
	}

	return secrets;
}

function findWranglerConfigFile(workersDir: string): string | null {
	for (const name of ["wrangler.toml", "wrangler.jsonc", "wrangler.json"]) {
		const p = path.join(workersDir, name);
		if (fs.existsSync(p)) return p;
	}
	return null;
}

function parseWranglerConfigFile(filePath: string): Record<string, unknown> {
	const content = fs.readFileSync(filePath, "utf-8");
	if (path.extname(filePath) === ".toml") {
		return TOML.parse(content) as Record<string, unknown>;
	}
	const noComments = content
		.replace(
			/\\"|"(?:\\"|[^"])*"|(\/\/[^\n\r]*|\/\*[\s\S]*?\*\/)/g,
			(m, comment) => (comment ? "" : m),
		)
		.replace(/,(\s*[}\]])/g, "$1");
	return JSON.parse(noComments);
}

export function loadWranglerConfigFile(
	workersDir: string,
): Record<string, unknown> | null {
	const p = findWranglerConfigFile(workersDir);
	if (!p) return null;
	return parseWranglerConfigFile(p);
}

/**
 * Resolve the env vars a local dev-server process should get, mirroring the
 * cloud deploy: process.env → omnibase/.env.<env>, plus `[vars]` from the
 * deployment's wrangler config after {VAR} interpolation.
 */
export function resolveStartEnv(
	projectRoot: string,
	envName: string,
	wranglerConfig?: Record<string, unknown> | null,
): Record<string, string> {
	const secrets = loadSecretsMap(projectRoot, envName);
	const out: Record<string, string> = {};
	for (const [k, v] of Object.entries(process.env)) {
		if (v !== undefined) out[k] = v;
	}
	Object.assign(out, secrets);

	if (wranglerConfig) {
		const resolved = interpolateValue(wranglerConfig, secrets) as Record<
			string,
			{ vars?: Record<string, unknown> }
		>;
		for (const [k, v] of Object.entries(resolved.vars ?? {})) {
			if (typeof v === "string") out[k] = v;
		}
	}

	return out;
}

export function interpolateValue(
	value: unknown,
	secrets: Record<string, string>,
): unknown {
	if (typeof value === "string") {
		const pattern = /\{(\w+)\}/g;
		if (!pattern.test(value)) return value;
		pattern.lastIndex = 0;
		return value.replace(pattern, (_, name) => secrets[name] ?? `{${name}}`);
	}

	if (Array.isArray(value)) {
		return value.map((item) => interpolateValue(item, secrets));
	}

	if (value !== null && typeof value === "object") {
		const result: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
			result[k] = interpolateValue(v, secrets);
		}
		return result;
	}

	return value;
}

export function loadConfig(projectRoot: string): OmnibaseConfig {
	const configPath = findConfigFile(projectRoot);

	if (!configPath) {
		return { deployments: [] };
	}

	try {
		const parsed = parseConfigFile(configPath);
		const rawDeployments =
			(parsed.deployments as Array<Record<string, unknown>> | undefined) ?? [];
		const rawLocal = parsed.local as LocalConfig | undefined;

		return {
			project_id: parsed.project_id as string | undefined,
			deployments: rawDeployments.map((d) => ({
				name: String(d.name ?? ""),
				path: d.path as string | undefined,
				port: d.port as number | undefined,
				...(d.auth === true ? { auth: true } : {}),
			})),
			auth: parsed.auth as AuthConfig | undefined,
			postgrest: parsed.postgrest as PostgrestConfig | undefined,
			local: rawLocal,
			env: parsed.env as Record<string, string> | undefined,
			versions: parsed.versions as Record<string, string> | undefined,
		};
	} catch (_error) {
		console.warn(`Warning: Could not parse config file at ${configPath}`);
		return { deployments: [] };
	}
}

export function localStripeModeOf(
	config: OmnibaseConfig,
): LocalStripeMode | undefined {
	const stripe = config.local?.stripe;
	if (stripe === undefined) return undefined;
	if (typeof stripe !== "object" || stripe === null || Array.isArray(stripe)) {
		throw new Error(
			`[local.stripe] must be a table with mode = "cloud" or "self-managed"`,
		);
	}
	const mode = (stripe as Record<string, unknown>).mode;
	if (mode === undefined) return undefined;
	if (mode === "cloud" || mode === "self-managed") return mode;
	throw new Error(
		`[local.stripe].mode must be "cloud" or "self-managed" (got ${JSON.stringify(mode)})`,
	);
}

function setTomlLocalStripeMode(
	content: string,
	mode: LocalStripeMode,
): string {
	const lines = content.split("\n");
	const headerPattern = /^\s*\[\s*local\.stripe\s*\]\s*(?:#.*)?$/;
	const anyTablePattern = /^\s*\[/;
	const headerIndex = lines.findIndex((line) => headerPattern.test(line));

	if (headerIndex === -1) {
		const trimmed = content.replace(/\s*$/, "");
		const prefix = trimmed.length > 0 ? `${trimmed}\n\n` : "";
		return `${prefix}[local.stripe]\nmode = "${mode}"\n`;
	}

	let sectionEnd = lines.length;
	for (let i = headerIndex + 1; i < lines.length; i++) {
		if (anyTablePattern.test(lines[i])) {
			sectionEnd = i;
			break;
		}
	}

	const modePattern = /^(\s*)mode\s*=/;
	let modeIndex = -1;
	for (let i = headerIndex + 1; i < sectionEnd; i++) {
		if (modePattern.test(lines[i])) {
			modeIndex = i;
			break;
		}
	}

	if (modeIndex !== -1) {
		const indent = lines[modeIndex].match(modePattern)?.[1] ?? "";
		lines[modeIndex] = `${indent}mode = "${mode}"`;
	} else {
		lines.splice(headerIndex + 1, 0, `mode = "${mode}"`);
	}
	return lines.join("\n");
}

export function setLocalStripeMode(
	projectRoot: string,
	mode: LocalStripeMode,
): void {
	if (mode !== "cloud" && mode !== "self-managed") {
		throw new Error(
			`[local.stripe].mode must be "cloud" or "self-managed" (got ${JSON.stringify(mode)})`,
		);
	}
	const configPath = findConfigFile(projectRoot);
	if (!configPath) {
		throw new Error(
			"Could not find omnibase/omnibase.toml to save [local.stripe].mode",
		);
	}
	if (path.extname(configPath) !== ".toml") {
		throw new Error(
			`Automatic local Stripe mode updates only support omnibase.toml; set [local.stripe].mode = "${mode}" manually in ${path.basename(configPath)}`,
		);
	}
	const content = fs.readFileSync(configPath, "utf-8");
	writeFileAtomic(configPath, setTomlLocalStripeMode(content, mode));
}

function setTomlProjectId(content: string, projectId: string): string {
	const lines = content.split("\n");
	const assignment = /^(\s*)project_id\s*=/;
	let firstTable = -1;
	let existing = -1;
	for (let i = 0; i < lines.length; i++) {
		if (firstTable === -1 && /^\s*\[/.test(lines[i])) {
			firstTable = i;
		}
		if (firstTable === -1 && assignment.test(lines[i])) {
			existing = i;
		}
	}
	const quoted = JSON.stringify(projectId);
	if (existing !== -1) {
		const indent = lines[existing].match(assignment)?.[1] ?? "";
		lines[existing] = `${indent}project_id = ${quoted}`;
	} else {
		const insertAt = firstTable === -1 ? lines.length : firstTable;
		lines.splice(insertAt, 0, `project_id = ${quoted}`);
	}
	return lines.join("\n");
}

export function setProjectId(projectRoot: string, projectId: string): void {
	const value = projectId.trim();
	if (!value) throw new Error("project_id cannot be empty");
	const configPath = findConfigFile(projectRoot);
	if (!configPath) {
		throw new Error("Could not find omnibase/omnibase.toml to save project_id");
	}
	if (path.extname(configPath) !== ".toml") {
		throw new Error(
			`Automatic project_id updates only support omnibase.toml; set project_id = "${value}" manually in ${path.basename(configPath)}`,
		);
	}
	const content = fs.readFileSync(configPath, "utf-8");
	writeFileAtomic(configPath, setTomlProjectId(content, value));
}

export function getResolvedConfig(
	projectRoot: string,
	envName?: string,
): OmnibaseConfig {
	const config = loadConfig(projectRoot);
	const secrets = withAuthWebsiteUrl(
		config,
		loadSecretsMap(projectRoot, envName),
		{ envName: envName || "local" },
	);
	return interpolateValue(config, secrets) as OmnibaseConfig;
}

/**
 * Sections pushed to the cloud: everything except [local] and the keys the CLI
 * uses to find the branch and the worker bundles.
 */
const CLI_ONLY_KEYS = new Set(["local", "project_id", "deployments"]);

export function cloudConfigOf(config: OmnibaseConfig): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(config)) {
		if (!CLI_ONLY_KEYS.has(key) && value !== undefined) {
			out[key] = value;
		}
	}
	return out;
}

export function localEnvFromConfig(
	config: OmnibaseConfig,
	projectRoot = process.cwd(),
): Record<string, string> {
	const out: Record<string, string> = {};

	const auth = config.auth;
	if (auth) {
		Object.assign(
			out,
			authEnvFromConfig(auth, {
				projectRoot,
				warn: (message) => logger.warn(message),
			}),
		);
	}

	const env = config.env;
	if (env && typeof env === "object") {
		for (const [k, v] of Object.entries(env as Record<string, unknown>)) {
			if (typeof v === "string") out[k] = v;
		}
	}

	const postgrest = config.postgrest;
	if (postgrest?.schemas && postgrest.schemas.length > 0) {
		out.PGRST_DB_SCHEMAS = postgrest.schemas.join(",");
	}

	return out;
}
