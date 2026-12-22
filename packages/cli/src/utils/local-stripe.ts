import * as fs from "node:fs";
import { input, password, select } from "@inquirer/prompts";
import { parse as dotenvParse } from "dotenv";
import {
	type LocalStripeMode,
	loadConfig,
	localStripeModeOf,
	setLocalStripeMode,
} from "./config";
import { localEnvFilePath, upsertLocalEnvFile } from "./local-env";

export const STRIPE_SECRET_KEY = "STRIPE_SECRET_KEY";
export const STRIPE_PUBLISHABLE_KEY = "STRIPE_PUBLISHABLE_KEY";

const PLACEHOLDER_VALUES = new Set([
	"stripe-secret-key",
	"stripe-publishable-key",
]);

export type StripeModeSelectFn = (options: {
	message: string;
	choices: Array<{ name: string; value: LocalStripeMode }>;
}) => Promise<LocalStripeMode>;

export interface StripeKeyPromptFns {
	promptSecret: (message: string) => Promise<string>;
	promptPublishable: (message: string) => Promise<string>;
}

export const defaultStripeModeSelect: StripeModeSelectFn = async (options) =>
	(await select(options)) as LocalStripeMode;

export const defaultStripeKeyPrompts: StripeKeyPromptFns = {
	promptSecret: (message) => password({ message, mask: true }),
	promptPublishable: (message) => input({ message, default: "" }),
};

export async function promptLocalStripeMode(
	selectFn: StripeModeSelectFn = defaultStripeModeSelect,
): Promise<LocalStripeMode> {
	return selectFn({
		message: "Local Stripe:",
		choices: [
			{ name: "Omnibase Cloud (managed sandbox)", value: "cloud" },
			{
				name: "Self-managed (use your own Stripe keys)",
				value: "self-managed",
			},
		],
	});
}

export interface InitStripeModeOptions {
	selfManaged?: boolean;
	yes?: boolean;
	interactive: boolean;
	selectFn?: StripeModeSelectFn;
}

export async function resolveInitStripeMode(
	options: InitStripeModeOptions,
): Promise<LocalStripeMode | undefined> {
	if (options.selfManaged) return "self-managed";
	if (options.yes || !options.interactive) return undefined;
	return promptLocalStripeMode(options.selectFn);
}

export interface StartStripeModeOptions {
	interactive: boolean;
	selectFn?: StripeModeSelectFn;
}

export async function ensureStartStripeMode(
	projectRoot: string,
	options: StartStripeModeOptions,
): Promise<LocalStripeMode | undefined> {
	const mode = localStripeModeOf(loadConfig(projectRoot));
	if (mode) return mode;
	if (!options.interactive) return undefined;
	const selected = await promptLocalStripeMode(options.selectFn);
	setLocalStripeMode(projectRoot, selected);
	return selected;
}

export function isUsableStripeKey(value: string | undefined): boolean {
	if (typeof value !== "string") return false;
	const trimmed = value.trim();
	return trimmed.length > 0 && !PLACEHOLDER_VALUES.has(trimmed);
}

export interface StripeKeyStatus {
	hasSecretKey: boolean;
	hasPublishableKey: boolean;
}

function localStripeKeyStatus(
	projectRoot: string,
	env: NodeJS.ProcessEnv,
): StripeKeyStatus {
	const envPath = localEnvFilePath(projectRoot);
	const fileEnv = fs.existsSync(envPath)
		? dotenvParse(fs.readFileSync(envPath, "utf-8"))
		: {};
	const readValue = (key: string) =>
		env[key] !== undefined ? env[key] : fileEnv[key];
	return {
		hasSecretKey: isUsableStripeKey(readValue(STRIPE_SECRET_KEY)),
		hasPublishableKey: isUsableStripeKey(readValue(STRIPE_PUBLISHABLE_KEY)),
	};
}

export interface StripeKeyPromptOptions {
	env?: NodeJS.ProcessEnv;
	promptFns?: StripeKeyPromptFns;
}

export interface MissingStripeKeysResult {
	entries: Record<string, string>;
	missing: string[];
}

export async function promptMissingSelfManagedStripeKeys(
	projectRoot: string,
	options: StripeKeyPromptOptions = {},
): Promise<MissingStripeKeysResult> {
	const env = options.env ?? process.env;
	const prompts = options.promptFns ?? defaultStripeKeyPrompts;
	const status = localStripeKeyStatus(projectRoot, env);
	const entries: Record<string, string> = {};

	if (!status.hasSecretKey) {
		const value = (
			await prompts.promptSecret(
				"Stripe secret key (sk_test_...; leave blank to skip):",
			)
		).trim();
		if (value) entries[STRIPE_SECRET_KEY] = value;
	}
	if (!status.hasPublishableKey) {
		const value = (
			await prompts.promptPublishable(
				"Stripe publishable key (pk_test_...; leave blank to skip):",
			)
		).trim();
		if (value) entries[STRIPE_PUBLISHABLE_KEY] = value;
	}

	const missing: string[] = [];
	if (!status.hasSecretKey && !entries[STRIPE_SECRET_KEY]) {
		missing.push(STRIPE_SECRET_KEY);
	}
	if (!status.hasPublishableKey && !entries[STRIPE_PUBLISHABLE_KEY]) {
		missing.push(STRIPE_PUBLISHABLE_KEY);
	}
	return { entries, missing };
}

export interface ConfigureSelfManagedOptions extends StripeKeyPromptOptions {
	interactive: boolean;
}

export interface ConfigureSelfManagedResult {
	saved: string[];
	missing: string[];
}

export async function configureSelfManagedStripe(
	projectRoot: string,
	options: ConfigureSelfManagedOptions,
): Promise<ConfigureSelfManagedResult> {
	const env = options.env ?? process.env;
	let entries: Record<string, string> = {};

	if (options.interactive) {
		entries = (
			await promptMissingSelfManagedStripeKeys(projectRoot, {
				env,
				promptFns: options.promptFns,
			})
		).entries;
	}

	const saved =
		Object.keys(entries).length > 0
			? upsertLocalEnvFile(projectRoot, entries, { env }).written
			: [];
	const after = localStripeKeyStatus(projectRoot, env);
	const missing: string[] = [];
	if (!after.hasSecretKey) missing.push(STRIPE_SECRET_KEY);
	if (!after.hasPublishableKey) missing.push(STRIPE_PUBLISHABLE_KEY);
	return { saved, missing };
}
