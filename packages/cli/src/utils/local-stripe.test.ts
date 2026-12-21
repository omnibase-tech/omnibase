import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "./config";
import { localEnvFilePath } from "./local-env";
import {
	configureSelfManagedStripe,
	ensureStartStripeMode,
	promptMissingSelfManagedStripeKeys,
	resolveInitStripeMode,
	STRIPE_PUBLISHABLE_KEY,
	STRIPE_SECRET_KEY,
} from "./local-stripe";

describe("resolveInitStripeMode", () => {
	test("--stripe-self-managed selects self-managed without prompting", async () => {
		let prompted = false;
		const mode = await resolveInitStripeMode({
			selfManaged: true,
			yes: true,
			interactive: true,
			selectFn: async () => {
				prompted = true;
				return "cloud";
			},
		});
		expect(mode).toBe("self-managed");
		expect(prompted).toBe(false);
	});

	test("interactive init prompts for the mode", async () => {
		let choices: Array<{ name: string; value: string }> = [];
		const mode = await resolveInitStripeMode({
			interactive: true,
			selectFn: async (options) => {
				choices = options.choices;
				return "cloud";
			},
		});
		expect(mode).toBe("cloud");
		expect(choices.map((choice) => choice.value)).toEqual([
			"cloud",
			"self-managed",
		]);
	});

	test("non-interactive and --yes runs leave mode unset without prompting", async () => {
		let prompted = false;
		const selectFn = async () => {
			prompted = true;
			return "cloud" as const;
		};
		expect(
			await resolveInitStripeMode({ interactive: false, selectFn }),
		).toBeUndefined();
		expect(
			await resolveInitStripeMode({ interactive: true, yes: true, selectFn }),
		).toBeUndefined();
		expect(prompted).toBe(false);
	});
});

describe("ensureStartStripeMode", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-start-stripe-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
		writeFileSync(
			join(root, "omnibase", "omnibase.toml"),
			'[local.stripe]\n# mode = "cloud"\n',
		);
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("returns the configured mode without prompting", async () => {
		writeFileSync(
			join(root, "omnibase", "omnibase.toml"),
			'[local.stripe]\nmode = "self-managed"\n',
		);
		let prompted = false;
		const mode = await ensureStartStripeMode(root, {
			interactive: true,
			selectFn: async () => {
				prompted = true;
				return "cloud";
			},
		});
		expect(mode).toBe("self-managed");
		expect(prompted).toBe(false);
	});

	test("prompts and persists mode when unset", async () => {
		const mode = await ensureStartStripeMode(root, {
			interactive: true,
			selectFn: async () => "cloud",
		});
		expect(mode).toBe("cloud");
		expect(loadConfig(root).local?.stripe?.mode).toBe("cloud");
		expect(
			readFileSync(join(root, "omnibase", "omnibase.toml"), "utf-8"),
		).toContain('mode = "cloud"');
	});

	test("non-interactive run leaves unset mode untouched", async () => {
		const mode = await ensureStartStripeMode(root, { interactive: false });
		expect(mode).toBeUndefined();
		expect(loadConfig(root).local?.stripe?.mode).toBeUndefined();
	});
});

describe("self-managed Stripe keys", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-stripe-keys-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("prompts only for missing keys and returns trimmed entries", async () => {
		const prompts: string[] = [];
		const result = await promptMissingSelfManagedStripeKeys(root, {
			env: {},
			promptFns: {
				promptSecret: async (message) => {
					prompts.push(message);
					return "  sk_test_secret  ";
				},
				promptPublishable: async (message) => {
					prompts.push(message);
					return " pk_test_public ";
				},
			},
		});
		expect(result).toEqual({
			entries: {
				STRIPE_SECRET_KEY: "sk_test_secret",
				STRIPE_PUBLISHABLE_KEY: "pk_test_public",
			},
			missing: [],
		});
		expect(prompts).toHaveLength(2);
	});

	test("does not prompt when keys are already configured", async () => {
		writeFileSync(
			localEnvFilePath(root),
			"STRIPE_SECRET_KEY=sk_test_existing\nSTRIPE_PUBLISHABLE_KEY=pk_test_existing\n",
		);
		let prompted = false;
		const result = await promptMissingSelfManagedStripeKeys(root, {
			env: {},
			promptFns: {
				promptSecret: async () => {
					prompted = true;
					return "";
				},
				promptPublishable: async () => {
					prompted = true;
					return "";
				},
			},
		});
		expect(result).toEqual({ entries: {}, missing: [] });
		expect(prompted).toBe(false);
	});

	test("process env keys count as configured and are not prompted", async () => {
		let publishablePrompted = false;
		const result = await promptMissingSelfManagedStripeKeys(root, {
			env: { STRIPE_SECRET_KEY: "sk_test_env" },
			promptFns: {
				promptSecret: async () => {
					throw new Error("secret should not be prompted");
				},
				promptPublishable: async () => {
					publishablePrompted = true;
					return "pk_test_public";
				},
			},
		});
		expect(result.entries).toEqual({
			STRIPE_PUBLISHABLE_KEY: "pk_test_public",
		});
		expect(publishablePrompted).toBe(true);
	});

	test("blank answers skip keys and report them missing", async () => {
		const result = await promptMissingSelfManagedStripeKeys(root, {
			env: {},
			promptFns: {
				promptSecret: async () => "   ",
				promptPublishable: async () => "",
			},
		});
		expect(result).toEqual({
			entries: {},
			missing: [STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY],
		});
	});

	test("template placeholder values are treated as missing", async () => {
		writeFileSync(
			localEnvFilePath(root),
			"STRIPE_SECRET_KEY=stripe-secret-key\nSTRIPE_PUBLISHABLE_KEY=stripe-publishable-key\n",
		);
		let prompted = 0;
		const result = await promptMissingSelfManagedStripeKeys(root, {
			env: {},
			promptFns: {
				promptSecret: async () => {
					prompted++;
					return "";
				},
				promptPublishable: async () => {
					prompted++;
					return "";
				},
			},
		});
		expect(prompted).toBe(2);
		expect(result.missing).toEqual([STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY]);
	});

	test("configure writes prompted keys to the env file", async () => {
		writeFileSync(
			localEnvFilePath(root),
			"# keep\nOMNIBASE_API_URL=http://localhost:8080\nSTRIPE_SECRET_KEY=\n",
		);
		const result = await configureSelfManagedStripe(root, {
			interactive: true,
			env: {},
			promptFns: {
				promptSecret: async () => "sk_test_secret",
				promptPublishable: async () => "pk_test_public",
			},
		});
		expect(result).toEqual({
			saved: [STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY],
			missing: [],
		});
		expect(readFileSync(localEnvFilePath(root), "utf-8")).toBe(
			"# keep\nOMNIBASE_API_URL=http://localhost:8080\nSTRIPE_SECRET_KEY=sk_test_secret\nSTRIPE_PUBLISHABLE_KEY=pk_test_public\n",
		);
	});

	test("non-interactive configure does not write and reports missing keys", async () => {
		const result = await configureSelfManagedStripe(root, {
			interactive: false,
			env: {},
		});
		expect(result).toEqual({
			saved: [],
			missing: [STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY],
		});
	});
});
