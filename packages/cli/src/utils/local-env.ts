import * as fs from "node:fs";
import * as path from "node:path";
import { parse as dotenvParse } from "dotenv";
import { writeFileAtomic } from "./atomic-file";
import { LOCAL_DEV_API_URL, LOCAL_DEV_SERVICE_KEY } from "./config";

export interface UpsertEnvOptions {
	env?: NodeJS.ProcessEnv;
	mode?: number;
}

export interface UpsertEnvResult {
	written: string[];
	skipped: string[];
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatEnvValue(value: string): string {
	return /^[A-Za-z0-9_./:@+-]*$/.test(value) ? value : JSON.stringify(value);
}

export function upsertEnvFile(
	filePath: string,
	entries: Record<string, string>,
	options: UpsertEnvOptions = {},
): UpsertEnvResult {
	const env = options.env ?? process.env;
	const skipped: string[] = [];
	const pending: Array<[string, string]> = [];

	for (const [key, value] of Object.entries(entries)) {
		const current = env[key]?.trim();
		if (current && current.toLowerCase() !== "placeholder") {
			skipped.push(key);
			continue;
		}
		pending.push([key, value]);
	}
	if (pending.length === 0) return { written: [], skipped };

	const original = fs.existsSync(filePath)
		? fs.readFileSync(filePath, "utf-8")
		: "";
	const lines =
		original === "" ? [] : original.replace(/\r?\n$/, "").split(/\r?\n/);
	const patterns = new Map(
		pending.map(([key]) => [
			key,
			new RegExp(`^(\\s*(?:export\\s+)?)${escapeRegExp(key)}\\s*=`),
		]),
	);
	const values = new Map(pending);
	const written = new Set<string>();
	const output: string[] = [];

	for (const line of lines) {
		let matchedKey: string | undefined;
		let matchedPrefix = "";
		for (const [key, pattern] of patterns) {
			const match = pattern.exec(line);
			if (match) {
				matchedKey = key;
				matchedPrefix = match[1];
				break;
			}
		}
		if (matchedKey === undefined) {
			output.push(line);
			continue;
		}
		if (written.has(matchedKey)) continue;
		output.push(
			`${matchedPrefix}${matchedKey}=${formatEnvValue(values.get(matchedKey) ?? "")}`,
		);
		written.add(matchedKey);
	}

	for (const [key, value] of pending) {
		if (written.has(key)) continue;
		output.push(`${key}=${formatEnvValue(value)}`);
		written.add(key);
	}

	writeFileAtomic(filePath, `${output.join("\n")}\n`, {
		mode: options.mode ?? 0o600,
	});
	return { written: [...written], skipped };
}

export function localEnvFilePath(projectRoot: string): string {
	return path.join(projectRoot, "omnibase", ".env.local");
}

export function upsertLocalEnvFile(
	projectRoot: string,
	entries: Record<string, string>,
	options: UpsertEnvOptions = {},
): UpsertEnvResult {
	return upsertEnvFile(localEnvFilePath(projectRoot), entries, options);
}

export function ensureLocalEnvDefaults(
	projectRoot: string,
	defaults: Record<string, string>,
	options: UpsertEnvOptions = {},
): UpsertEnvResult {
	const envPath = localEnvFilePath(projectRoot);
	if (!fs.existsSync(envPath)) {
		writeFileAtomic(envPath, "", { mode: options.mode ?? 0o600 });
	}
	const current = dotenvParse(fs.readFileSync(envPath, "utf-8"));
	const missing: Record<string, string> = {};
	for (const [key, value] of Object.entries(defaults)) {
		if (!current[key]?.trim()) missing[key] = value;
	}
	if (Object.keys(missing).length === 0) {
		return { written: [], skipped: [] };
	}
	return upsertLocalEnvFile(projectRoot, missing, options);
}

export function ensureLocalEnvFile(projectRoot: string): UpsertEnvResult {
	const envExample = path.join(projectRoot, "omnibase", ".env.example");
	const envLocal = localEnvFilePath(projectRoot);
	if (!fs.existsSync(envLocal)) {
		if (fs.existsSync(envExample)) {
			fs.copyFileSync(envExample, envLocal);
		} else {
			writeFileAtomic(envLocal, "", { mode: 0o600 });
		}
	}
	return ensureLocalEnvDefaults(projectRoot, {
		OMNIBASE_API_URL: LOCAL_DEV_API_URL,
		OMNIBASE_SERVICE_KEY: LOCAL_DEV_SERVICE_KEY,
	});
}
