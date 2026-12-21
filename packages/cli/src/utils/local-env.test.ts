import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	ensureLocalEnvDefaults,
	ensureLocalEnvFile,
	localEnvFilePath,
	upsertEnvFile,
	upsertLocalEnvFile,
} from "./local-env";

describe("upsertEnvFile", () => {
	let root: string;
	let envFile: string;

	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-env-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
		envFile = join(root, "omnibase", ".env.local");
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("appends new keys while preserving comments and unrelated lines", () => {
		writeFileSync(
			envFile,
			"# existing comment\nOMNIBASE_API_URL=http://localhost:8080\nSTRIPE_SECRET_KEY=\n",
		);
		const result = upsertEnvFile(
			envFile,
			{
				STRIPE_SECRET_KEY: "sk_test_secret",
				STRIPE_PUBLISHABLE_KEY: "pk_test_public",
			},
			{ env: {} },
		);
		expect(result).toEqual({
			written: ["STRIPE_SECRET_KEY", "STRIPE_PUBLISHABLE_KEY"],
			skipped: [],
		});
		expect(readFileSync(envFile, "utf-8")).toBe(
			"# existing comment\nOMNIBASE_API_URL=http://localhost:8080\nSTRIPE_SECRET_KEY=sk_test_secret\nSTRIPE_PUBLISHABLE_KEY=pk_test_public\n",
		);
	});

	test("creates a new env file with restrictive permissions", () => {
		upsertEnvFile(
			envFile,
			{ STRIPE_SECRET_KEY: "sk_test_secret" },
			{ env: {} },
		);
		expect(readFileSync(envFile, "utf-8")).toBe(
			"STRIPE_SECRET_KEY=sk_test_secret\n",
		);
		expect(statSync(envFile).mode & 0o777).toBe(0o600);
	});

	test("does not overwrite values supplied by process env", () => {
		writeFileSync(envFile, "STRIPE_SECRET_KEY=\n");
		const result = upsertEnvFile(
			envFile,
			{
				STRIPE_SECRET_KEY: "sk_test_from_prompt",
				STRIPE_PUBLISHABLE_KEY: "pk_test_public",
			},
			{ env: { STRIPE_SECRET_KEY: "sk_test_from_env" } },
		);
		expect(result).toEqual({
			written: ["STRIPE_PUBLISHABLE_KEY"],
			skipped: ["STRIPE_SECRET_KEY"],
		});
		expect(readFileSync(envFile, "utf-8")).toBe(
			"STRIPE_SECRET_KEY=\nSTRIPE_PUBLISHABLE_KEY=pk_test_public\n",
		);
	});

	test("does not create a file when every key is supplied by process env", () => {
		const result = upsertEnvFile(
			envFile,
			{ STRIPE_SECRET_KEY: "sk_test_from_prompt" },
			{ env: { STRIPE_SECRET_KEY: "sk_test_from_env" } },
		);
		expect(result).toEqual({
			written: [],
			skipped: ["STRIPE_SECRET_KEY"],
		});
		expect(existsSync(envFile)).toBe(false);
	});

	test("replaces exported assignments and removes duplicates", () => {
		writeFileSync(
			envFile,
			"export STRIPE_SECRET_KEY=old\nexport STRIPE_SECRET_KEY=older\n",
		);
		upsertEnvFile(envFile, { STRIPE_SECRET_KEY: "new" }, { env: {} });
		expect(readFileSync(envFile, "utf-8")).toBe(
			"export STRIPE_SECRET_KEY=new\n",
		);
	});

	test("quotes values with whitespace or comment characters", () => {
		upsertEnvFile(
			envFile,
			{ STRIPE_PUBLISHABLE_KEY: "value with # space" },
			{ env: {} },
		);
		expect(readFileSync(envFile, "utf-8")).toBe(
			'STRIPE_PUBLISHABLE_KEY="value with # space"\n',
		);
	});

	test("leaves no temporary files behind", () => {
		upsertEnvFile(
			envFile,
			{ STRIPE_SECRET_KEY: "sk_test_secret" },
			{ env: {} },
		);
		expect(
			readdirSync(join(root, "omnibase")).some((name) => name.endsWith(".tmp")),
		).toBe(false);
	});
});

describe("upsertLocalEnvFile", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-local-env-"));
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("targets omnibase/.env.local", () => {
		upsertLocalEnvFile(
			root,
			{ STRIPE_SECRET_KEY: "sk_test_secret" },
			{ env: {} },
		);
		expect(localEnvFilePath(root)).toBe(join(root, "omnibase", ".env.local"));
		expect(readFileSync(localEnvFilePath(root), "utf-8")).toBe(
			"STRIPE_SECRET_KEY=sk_test_secret\n",
		);
	});
});

describe("ensureLocalEnvFile", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-ensure-env-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("copies the example env file and preserves its values", () => {
		writeFileSync(
			join(root, "omnibase", ".env.example"),
			"# example\nOMNIBASE_API_URL=http://localhost:9999\nOMNIBASE_SERVICE_KEY=custom-key\n",
		);

		const result = ensureLocalEnvFile(root);

		expect(result).toEqual({ written: [], skipped: [] });
		expect(readFileSync(localEnvFilePath(root), "utf-8")).toBe(
			"# example\nOMNIBASE_API_URL=http://localhost:9999\nOMNIBASE_SERVICE_KEY=custom-key\n",
		);
	});

	test("fills missing local API defaults when the env file is blank or partial", () => {
		writeFileSync(localEnvFilePath(root), "# keep\nOMNIBASE_API_URL=\n");

		const result = ensureLocalEnvFile(root);

		expect(result.written).toEqual([
			"OMNIBASE_API_URL",
			"OMNIBASE_SERVICE_KEY",
		]);
		expect(readFileSync(localEnvFilePath(root), "utf-8")).toBe(
			"# keep\nOMNIBASE_API_URL=http://localhost:8080\nOMNIBASE_SERVICE_KEY=VERY_SECRET_KEY\n",
		);
	});

	test("creates .env.local with defaults when no example exists", () => {
		ensureLocalEnvFile(root);

		expect(readFileSync(localEnvFilePath(root), "utf-8")).toBe(
			"OMNIBASE_API_URL=http://localhost:8080\nOMNIBASE_SERVICE_KEY=VERY_SECRET_KEY\n",
		);
	});

	test("preserves custom values and does not overwrite process env keys", () => {
		writeFileSync(
			localEnvFilePath(root),
			"OMNIBASE_API_URL=https://custom.example.com\nOMNIBASE_SERVICE_KEY=\n",
		);

		const result = ensureLocalEnvDefaults(
			root,
			{
				OMNIBASE_API_URL: "http://localhost:8080",
				OMNIBASE_SERVICE_KEY: "VERY_SECRET_KEY",
			},
			{ env: { OMNIBASE_SERVICE_KEY: "from-process" } },
		);

		expect(result).toEqual({
			written: [],
			skipped: ["OMNIBASE_SERVICE_KEY"],
		});
		expect(readFileSync(localEnvFilePath(root), "utf-8")).toBe(
			"OMNIBASE_API_URL=https://custom.example.com\nOMNIBASE_SERVICE_KEY=\n",
		);
	});
});
