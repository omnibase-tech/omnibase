import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import * as os from "node:os";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	getLocalStripeBranchState,
	getLocalStripeStatePath,
	managedLocalStateKey,
	setLocalStripeBranchState,
} from "./local-stripe-state";

describe("local Stripe branch state", () => {
	let home: string;
	let homedirSpy: ReturnType<typeof spyOn>;
	beforeEach(() => {
		home = mkdtempSync(join(tmpdir(), "omni-stripe-state-"));
		homedirSpy = spyOn(os, "homedir").mockReturnValue(home);
	});
	afterEach(() => {
		homedirSpy.mockRestore();
		rmSync(home, { recursive: true, force: true });
	});

	test("stores and retrieves branch IDs keyed by server, project, and API key", () => {
		const first = managedLocalStateKey({
			managedHostingUrl: "http://localhost:8003/",
			projectId: "project-1",
			apiKeyId: "key-1",
		});
		const second = managedLocalStateKey({
			managedHostingUrl: "http://localhost:8003",
			projectId: "project-1",
			apiKeyId: "key-2",
		});
		expect(first).toBe("http://localhost:8003|project-1|key-1");
		expect(first).not.toBe(second);

		setLocalStripeBranchState(first, {
			branch_id: "branch-1",
			branch_name: "local-key1",
		});
		expect(getLocalStripeBranchState(first)).toEqual({
			branch_id: "branch-1",
			branch_name: "local-key1",
		});
		expect(getLocalStripeBranchState(second)).toBeUndefined();
	});

	test("writes the state file atomically with owner-only permissions", () => {
		setLocalStripeBranchState("key", { branch_id: "branch-1" });
		const statePath = getLocalStripeStatePath();
		expect(statePath).toBe(join(home, ".omnibase", "local-stripe-state.json"));
		expect(statSync(statePath).mode & 0o777).toBe(0o600);
		const parsed = JSON.parse(readFileSync(statePath, "utf-8"));
		expect(parsed.branches.key.branch_id).toBe("branch-1");
	});

	test("ignores corrupt or malformed state files", () => {
		mkdirSync(join(home, ".omnibase"), { recursive: true });
		writeFileSync(getLocalStripeStatePath(), "not json");
		expect(getLocalStripeBranchState("key")).toBeUndefined();

		writeFileSync(
			getLocalStripeStatePath(),
			JSON.stringify({
				branches: { bad: { branch_id: 123 }, good: { branch_id: "b1" } },
			}),
		);
		expect(getLocalStripeBranchState("bad")).toBeUndefined();
		expect(getLocalStripeBranchState("good")).toEqual({ branch_id: "b1" });
	});
});
