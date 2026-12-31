import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { unwrapManagedHostingData } from "../utils/api-client";
import {
	buildBranchEnv,
	describeDisk,
	describeLiteMove,
	describeSize,
	findLiveBranchByName,
	findPlanById,
	findPostgresById,
	findSize,
	isGoneBranchStatus,
	isListedCloudBranch,
	moveProgress,
	newBranchSteps,
	parseDiskMax,
	pickLiveBranch,
	planNewBranch,
	postgresIdForSize,
} from "./branch";

test("unwrapManagedHostingData accepts wrapped and raw responses", () => {
	expect(unwrapManagedHostingData({ data: { tenant_id: "t1" } })).toEqual({
		tenant_id: "t1",
	});
	expect(unwrapManagedHostingData({ tenant_id: "t1" })).toEqual({
		tenant_id: "t1",
	});
});

const branches = [
	{ id: "1", name: "pr-1", slug: "abc", status: "deleted" },
	{ id: "2", name: "pr-1", slug: "def", status: "active" },
	{ id: "3", name: "pr-2", slug: "ghi", status: "provisioning" },
];

test("sizes map to their database size", () => {
	expect(postgresIdForSize("lite")).toBe("postgres_lite");
	expect(postgresIdForSize("dedicated_s")).toBe("postgres_dedicated_s");
	expect(postgresIdForSize("Scale-M")).toBe("postgres_scale_m");
});

describe("branch selection", () => {
	test("deleted and deleting branches are gone", () => {
		expect(isGoneBranchStatus("deleted")).toBe(true);
		expect(isGoneBranchStatus("deleting")).toBe(true);
		expect(isGoneBranchStatus("active")).toBe(false);
	});

	test("findLiveBranchByName prefers the newest live branch", () => {
		expect(findLiveBranchByName(branches, "pr-1")?.id).toBe("2");
		expect(findLiveBranchByName(branches, "missing")).toBeUndefined();
	});

	test("pickLiveBranch resolves by id, name, or slug and ignores deleted matches", () => {
		expect(pickLiveBranch(branches, "pr-1")?.id).toBe("2");
		expect(pickLiveBranch(branches, "def")?.id).toBe("2");
		expect(pickLiveBranch(branches, "3")?.id).toBe("3");
	});
});

describe("newBranchSteps", () => {
	test("includes bun install until the app's packages are installed", () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), "omnibase-steps-"));
		expect(newBranchSteps(root).join()).not.toContain("bun install");
		fs.writeFileSync(path.join(root, "package.json"), "{}");
		expect(newBranchSteps(root)).toEqual([
			"  omnibase sync",
			"  bun install",
			"  omnibase workers deploy",
		]);
		fs.mkdirSync(path.join(root, "node_modules"));
		expect(newBranchSteps(root).join()).not.toContain("bun install");
		fs.rmSync(root, { recursive: true });
	});
});

describe("planNewBranch", () => {
	const local = {
		id: "l",
		name: "local-abc",
		status: "active",
		type: "local",
	};
	const main = { id: "m", name: "main", status: "active", type: "deployed" };

	test("the first cloud branch is main, even with a local branch", () => {
		expect(planNewBranch([])).toEqual({ name: "main" });
		expect(planNewBranch([local])).toEqual({ name: "main" });
		expect(planNewBranch([local], "main")).toEqual({ name: "main" });
	});

	test("another name is refused until main exists", () => {
		expect(() => planNewBranch([local], "staging")).toThrow(
			"always called 'main'",
		);
	});

	test("a main that is still starting is picked up again", () => {
		const starting = { ...main, status: "provisioning" };
		expect(planNewBranch([starting])).toEqual({
			name: "main",
			existing: starting,
		});
		expect(planNewBranch([starting], "staging")).toEqual({ name: "staging" });
	});

	test("once main exists the name is yours", () => {
		expect(planNewBranch([main])).toEqual({ name: undefined });
		expect(planNewBranch([main], "staging")).toEqual({ name: "staging" });
	});
});

describe("listed cloud branches", () => {
	test("only active non-local branches are listed", () => {
		expect(
			[
				{ id: "1", name: "main", status: "active", type: "deployed" },
				{ id: "2", name: "local-key", status: "active", type: "local" },
				{ id: "3", name: "pr-1", status: "provisioning", type: "deployed" },
				{ id: "4", name: "failed-branch", status: "failed", type: "deployed" },
				{
					id: "5",
					name: "deleted-branch",
					status: "deleted",
					type: "deployed",
				},
				{
					id: "6",
					name: "failed-deletion",
					status: "failed_deletion",
					type: "deployed",
				},
				{
					id: "7",
					name: "suspended-branch",
					status: "suspended",
					type: "deployed",
				},
			]
				.filter(isListedCloudBranch)
				.map((branch) => branch.id),
		).toEqual(["1"]);
	});
});

describe("buildBranchEnv", () => {
	test("derives branch API and dashboard URLs from the branch host", () => {
		const env = buildBranchEnv({
			apiUrl: "https://my-project-abc.omnibase-projects.app",
			postgrestUrl: "https://my-project-abc.omnibase-projects.app/api/v1/rest",
			serviceKey: "svc_key",
			managedHostingUrl: "https://api.omnibase.tech",
			cookieDomain: ".omnibase.tech",
			websiteUrl: "https://my-project-abc-dashboard.omnibase-workers.app",
		});

		expect(env.OMNIBASE_API_URL).toBe(
			"https://my-project-abc.omnibase-projects.app",
		);
		expect(env.NEXT_PUBLIC_OMNIBASE_API_URL).toBe(
			"https://my-project-abc.omnibase-projects.app",
		);
		expect(env.OMNIBASE_POSTGREST_URL).toBe(
			"https://my-project-abc.omnibase-projects.app/api/v1/rest",
		);
		expect(env.NEXT_PUBLIC_WEBSITE_URL).toBe(
			"https://my-project-abc-dashboard.omnibase-workers.app",
		);
		expect(env.OMNIBASE_SERVICE_KEY).toBe("svc_key");
		expect(env.OMNIBASE_COOKIE_DOMAIN).toBe(".omnibase.tech");
	});

	test("keeps the session cookie on the app's own address by default", () => {
		const env = buildBranchEnv({
			apiUrl: "https://my-project-abc.omnibase-projects.app",
			serviceKey: "svc_key",
			managedHostingUrl: "https://api.omnibase.tech",
			websiteUrl: "https://my-project-abc-web.omnibase-workers.app",
		});

		expect(env.OMNIBASE_COOKIE_DOMAIN).toBe("");
	});

	test("uses the website URL for every website setting", () => {
		const env = buildBranchEnv({
			apiUrl: "https://my-project-abc.omnibase-projects.app",
			serviceKey: "svc_key",
			managedHostingUrl: "https://api.omnibase.tech",
			websiteUrl: "https://dashboard.preview.example.com/",
		});

		expect(env.WEBSITE_URL).toBe("https://dashboard.preview.example.com");
		expect(env.NEXT_PUBLIC_WEBSITE_URL).toBe(
			"https://dashboard.preview.example.com",
		);
		expect(env.ALLOWED_RETURN_URLS).toBe(
			"https://dashboard.preview.example.com",
		);
	});
});

describe("branch plan resolution", () => {
	const plans = [
		{
			id: "lite_tier",
			display_name: "Lite",
			postgres: [{ id: "postgres_lite", name: "Lite" }],
			regions: [{ id: "eu", name: "European Union" }],
		},
		{
			id: "scaled_tier",
			display_name: "Scaled",
			postgres: [
				{ id: "scaled_postgres_starter", name: "Starter" },
				{ id: "scaled_postgres_xl", name: "XL" },
			],
			regions: [{ id: "eu", name: "European Union" }],
		},
	];

	test("finds a plan by id", () => {
		expect(findPlanById(plans, "scaled_tier")?.id).toBe("scaled_tier");
		expect(findPlanById(plans, "missing")).toBeUndefined();
	});

	test("finds a postgres option within the plan", () => {
		const plan = findPlanById(plans, "scaled_tier");
		expect(plan).toBeDefined();
		if (!plan) throw new Error("expected plan");
		expect(findPostgresById(plan, "scaled_postgres_xl")?.id).toBe(
			"scaled_postgres_xl",
		);
		expect(findPostgresById(plan, "postgres_lite")).toBeUndefined();
	});
});

describe("branch size and disk", () => {
	const plans = [
		{
			id: "scale_tier",
			postgres: [
				{
					id: "postgres_scale_s",
					name: "Scale S",
					rate: { hourly_cents: 5.804, monthly_cents: 3900 },
				},
			],
		},
	];

	test("a size shows its price", () => {
		expect(describeSize(findSize(plans, "scale-s"))).toBe(
			"Scale S (about $39 a month)",
		);
	});

	test("an unknown size lists the real ones", () => {
		expect(() => findSize(plans, "huge")).toThrow("scale_s");
	});

	test("a move is done once the branch has its new size", () => {
		const target = "postgres_scale_s";
		const lite = { postgres_id: "postgres_lite" };
		expect(
			moveProgress({ ...lite, moving_to_postgres_id: target }, target),
		).toBe("moving");
		expect(
			moveProgress(
				{ postgres_id: target, moving_to_postgres_id: target },
				target,
			),
		).toBe("finishing");
		expect(
			moveProgress(
				{ postgres_id: target, moving_to_postgres_id: null },
				target,
			),
		).toBe("done");
		expect(moveProgress({ ...lite, moving_to_postgres_id: null }, target)).toBe(
			"undone",
		);
	});

	test("the disk maximum must be whole GB", () => {
		expect(parseDiskMax("50")).toBe(50);
		expect(() => parseDiskMax("1.5")).toThrow();
		expect(() => parseDiskMax("lots")).toThrow();
	});

	test("says when a disk can't grow", () => {
		expect(
			describeDisk({
				size_gb: 1,
				max_gb: 1,
				used_bytes: null,
				included_gb: 1,
				largest_max_gb: 1,
				extra_gb_month_cents: 12.5,
			}),
		).toContain("Maximum: doesn't grow on the Free plan");
	});

	test("the disk shows its use and limits", () => {
		expect(
			describeDisk({
				size_gb: 10,
				max_gb: 50,
				used_bytes: 1024 ** 3,
				included_gb: 10,
				largest_max_gb: 500,
				extra_gb_month_cents: 25,
			}),
		).toEqual([
			"Used: 1.00 GB",
			"Size: 10 GB (10 GB included)",
			"Maximum: 50 GB (up to 500 GB)",
			"Extra disk: $0.25 per GB a month",
		]);
	});

	test("moving to Lite shows the price with the disk", () => {
		const lite = {
			id: "postgres_lite",
			name: "Lite",
			rate: { hourly_cents: 0.744, monthly_cents: 500 },
		} as Parameters<typeof describeLiteMove>[1];
		const disk = {
			size_gb: 10,
			max_gb: 100,
			included_gb: 10,
			largest_max_gb: 1000,
			extra_gb_month_cents: 12.5,
		};
		expect(describeLiteMove("main", lite, disk)).toContain("$6.13 a month");
		expect(describeLiteMove("main", lite, { ...disk, size_gb: 1 })).toContain(
			"$5.00 a month",
		);
	});
});
