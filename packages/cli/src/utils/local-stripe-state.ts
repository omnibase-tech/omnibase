import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { writeFileAtomic } from "./atomic-file";

export interface LocalStripeBranchState {
	branch_id: string;
	branch_name?: string;
}

interface LocalStripeStateFile {
	branches: Record<string, LocalStripeBranchState>;
}

export function getLocalStripeStatePath(): string {
	return path.join(os.homedir(), ".omnibase", "local-stripe-state.json");
}

function emptyState(): LocalStripeStateFile {
	return { branches: {} };
}

function loadState(): LocalStripeStateFile {
	const filePath = getLocalStripeStatePath();
	if (!fs.existsSync(filePath)) return emptyState();
	try {
		const parsed = JSON.parse(
			fs.readFileSync(filePath, "utf-8"),
		) as Partial<LocalStripeStateFile>;
		if (
			!parsed ||
			typeof parsed.branches !== "object" ||
			parsed.branches === null
		) {
			return emptyState();
		}
		const branches: Record<string, LocalStripeBranchState> = {};
		for (const [key, value] of Object.entries(parsed.branches)) {
			if (
				value &&
				typeof value === "object" &&
				typeof (value as LocalStripeBranchState).branch_id === "string"
			) {
				branches[key] = value as LocalStripeBranchState;
			}
		}
		return { branches };
	} catch {
		return emptyState();
	}
}

function saveState(state: LocalStripeStateFile): void {
	writeFileAtomic(
		getLocalStripeStatePath(),
		`${JSON.stringify(state, null, 2)}\n`,
		{ mode: 0o600 },
	);
}

export function managedLocalStateKey(args: {
	managedHostingUrl: string;
	projectId: string;
	apiKeyId: string;
}): string {
	const url = args.managedHostingUrl.replace(/\/+$/, "");
	return `${url}|${args.projectId}|${args.apiKeyId}`;
}

export function getLocalStripeBranchState(
	key: string,
): LocalStripeBranchState | undefined {
	return loadState().branches[key];
}

export function setLocalStripeBranchState(
	key: string,
	value: LocalStripeBranchState,
): void {
	const state = loadState();
	state.branches[key] = value;
	saveState(state);
}
