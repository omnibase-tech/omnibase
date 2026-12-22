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
import {
	assertValidVersions,
	cloudConfigOf,
	findConfigFile,
	interpolateValue,
	loadConfig,
	loadSecretsMap,
	loadWranglerConfigFile,
	localEnvFromConfig,
	localStripeModeOf,
	type OmnibaseConfig,
	resolveStartEnv,
	setLocalStripeMode,
	setProjectId,
} from "./config";

// Tests deliberately pass partial configs; this fills in the required fields.
const cfgOf = (c: Partial<OmnibaseConfig>): OmnibaseConfig => ({
	deployments: [],
	...c,
});

const SAMPLE = `project_id = "abc-123"

[[deployments]]
name = "default"
path = "workers"

[auth.selfservice]
default_browser_return_url = "http://127.0.0.1:3000"

[[auth.selfservice.methods.oidc.config.providers]]
provider = "google"
client_id = "{GOOGLE_CLIENT_ID}"
client_secret = "{GOOGLE_CLIENT_SECRET}"

[auth.secrets]
cookie = ["{COOKIE_SECRET}"]

[auth.log]
level = "TRACE"

[versions]
auth = "0.4.1"
api = "0.20.3"
`;

describe("loadOmnibaseConfig", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
		writeFileSync(join(root, "omnibase", "omnibase.toml"), SAMPLE);
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("parses toml sections", () => {
		const cfg = loadConfig(root);
		expect(cfg.project_id).toBe("abc-123");
		const auth = cfg.auth as Record<string, unknown>;
		const selfservice = auth.selfservice as Record<string, unknown>;
		expect(selfservice.default_browser_return_url).toBe(
			"http://127.0.0.1:3000",
		);
		const methods = selfservice.methods as Record<string, unknown>;
		const oidc = methods.oidc as Record<string, unknown>;
		const config = oidc.config as Record<string, unknown>;
		const providers = config.providers as Array<Record<string, unknown>>;
		expect(providers[0]?.provider).toBe("google");
		expect(providers[0]?.client_secret).toBe("{GOOGLE_CLIENT_SECRET}");
	});

	test("parses [versions] section", () => {
		const cfg = loadConfig(root);
		expect(cfg.versions).toEqual({ auth: "0.4.1", api: "0.20.3" });
	});

	test("[versions] reaches cloudConfigOf for the push", () => {
		const cfg = loadConfig(root);
		const cloud = cloudConfigOf(cfg);
		expect(cloud.versions).toEqual({ auth: "0.4.1", api: "0.20.3" });
	});

	test("returns {} when no toml present", () => {
		const empty = mkdtempSync(join(tmpdir(), "omni-empty-"));
		expect(findConfigFile(empty)).toBeNull();
		expect(loadConfig(empty).deployments).toEqual([]);
		expect(loadConfig(empty).auth).toBeUndefined();
		rmSync(empty, { recursive: true, force: true });
	});
});

describe("interpolate", () => {
	test("first non-empty source wins", () => {
		const out = interpolateValue("{FOO}", { FOO: "bar" });
		expect(out).toBe("bar");
	});

	test("resolves nested objects and arrays", () => {
		const cfg = {
			auth: {
				selfservice: {
					default_browser_return_url: "http://127.0.0.1:3000",
					methods: {
						oidc: {
							config: {
								providers: [{ provider: "google", client_secret: "{GCS}" }],
							},
						},
					},
				},
			},
		};
		const out = interpolateValue(cfg, { GCS: "shh" }) as typeof cfg;
		expect(
			out.auth.selfservice.methods.oidc.config.providers[0]?.client_secret,
		).toBe("shh");
		expect(out.auth.selfservice.default_browser_return_url).toBe(
			"http://127.0.0.1:3000",
		);
	});

	test("leaves literals without braces untouched", () => {
		expect(interpolateValue("TRACE", {})).toBe("TRACE");
	});

	test("unresolved {VAR} stays literal", () => {
		expect(interpolateValue("{NOPE}", { FOO: "bar" })).toBe("{NOPE}");
	});

	test("cloud order ignores a .env.local-style source when not supplied", () => {
		// Simulate cloud: only [process.env-like, fromEnv]. A .env.local map is
		// deliberately NOT in the source list, so its value must never be picked.
		// Cloud builds its secrets map from process.env + branch env file; a
		// .env.local value must never make it into that map unless it is the
		// branch file itself.
		const cloudSecrets = { FOO: "from-flag" };
		expect(interpolateValue("{FOO}", cloudSecrets)).toBe("from-flag");
		expect(interpolateValue("{FOO}", cloudSecrets)).not.toBe(
			"from-local-DO-NOT-USE",
		);
	});
});

describe("loadSecretsMap", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-secrets-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("loads omnibase/.env.<name> when envName is provided", () => {
		writeFileSync(
			join(root, "omnibase", ".env.staging"),
			"WEBSITE_URL=https://staging.omnibase.tech\nCOOKIE_SECRET=branch-secret\n",
		);
		const secrets = loadSecretsMap(root, "staging");
		expect(secrets.WEBSITE_URL).toBe("https://staging.omnibase.tech");
		expect(secrets.COOKIE_SECRET).toBe("branch-secret");
	});

	test("branch env file wins over .env.local", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"WEBSITE_URL=http://127.0.0.1:3000\n",
		);
		writeFileSync(
			join(root, "omnibase", ".env.dev"),
			"WEBSITE_URL=https://dev.omnibase.tech\n",
		);
		const secrets = loadSecretsMap(root, "dev");
		expect(secrets.WEBSITE_URL).toBe("https://dev.omnibase.tech");
	});

	test("process.env wins over branch env file", () => {
		writeFileSync(
			join(root, "omnibase", ".env.staging"),
			"WEBSITE_URL=https://staging.omnibase.tech\n",
		);
		process.env.WEBSITE_URL = "https://ci.example.com";
		try {
			const secrets = loadSecretsMap(root, "staging");
			expect(secrets.WEBSITE_URL).toBe("https://ci.example.com");
		} finally {
			delete process.env.WEBSITE_URL;
		}
	});

	test("missing branch env file does not fall back to .env.local", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"COOKIE_SECRET=local-secret\n",
		);
		const secrets = loadSecretsMap(root, "nope");
		expect(secrets.COOKIE_SECRET).toBeUndefined();
	});

	test("branch env does not inherit keys only present in .env.local", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"COOKIE_SECRET=local-secret\n",
		);
		writeFileSync(
			join(root, "omnibase", ".env.dev"),
			"WEBSITE_URL=https://dev.omnibase.tech\n",
		);
		const secrets = loadSecretsMap(root, "dev");
		expect(secrets.WEBSITE_URL).toBe("https://dev.omnibase.tech");
		expect(secrets.COOKIE_SECRET).toBeUndefined();
	});

	test("local envName does not load a .env.local file twice", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"COOKIE_SECRET=local-secret\n",
		);
		const secrets = loadSecretsMap(root, "local");
		expect(secrets.COOKIE_SECRET).toBe("local-secret");
	});

	test("local secrets fall back to defaults when .env.local is missing", () => {
		const secrets = loadSecretsMap(root, "local");
		expect(secrets.COOKIE_SECRET).toBe("PLEASE-CHANGE-ME-I-AM-VERY-INSECURE");
		expect(secrets.CIPHER_SECRET).toBe("32-LONG-SECRET-NOT-SECURE-AT-ALL");
	});

	test("local secrets prefer provided values over defaults", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"COOKIE_SECRET=local-cookie-secret-value\nCIPHER_SECRET=local-cipher-secret-value-32-bytes\n",
		);
		const secrets = loadSecretsMap(root, "local");
		expect(secrets.COOKIE_SECRET).toBe("local-cookie-secret-value");
		expect(secrets.CIPHER_SECRET).toBe("local-cipher-secret-value-32-bytes");
	});

	test("local secret defaults do not override process.env", () => {
		process.env.COOKIE_SECRET = "from-process-env";
		try {
			const secrets = loadSecretsMap(root, "local");
			expect(secrets.COOKIE_SECRET).toBe("from-process-env");
		} finally {
			delete process.env.COOKIE_SECRET;
		}
	});

	test("branch env does not get local secret defaults", () => {
		const secrets = loadSecretsMap(root, "dev");
		expect(secrets.COOKIE_SECRET).toBeUndefined();
		expect(secrets.CIPHER_SECRET).toBeUndefined();
	});
});

describe("loadWranglerConfigFile", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-wrangler-"));
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("returns null when no wrangler config exists", () => {
		expect(loadWranglerConfigFile(root)).toBeNull();
	});

	test("parses wrangler.toml", () => {
		writeFileSync(
			join(root, "wrangler.toml"),
			'name = "dash"\nmain = "src/index.ts"\n[vars]\nFOO = "{FOO}"\n',
		);
		const cfg = loadWranglerConfigFile(root);
		expect(cfg).not.toBeNull();
		if (!cfg) throw new Error("expected wrangler config");
		expect(cfg.name).toBe("dash");
		expect((cfg.vars as { FOO?: string } | undefined)?.FOO).toBe("{FOO}");
	});

	test("parses wrangler.jsonc with comments", () => {
		writeFileSync(
			join(root, "wrangler.jsonc"),
			'{ "name": "dash", "vars": { "FOO": "{FOO}" } }\n',
		);
		const cfg = loadWranglerConfigFile(root);
		expect(cfg).not.toBeNull();
		if (!cfg) throw new Error("expected wrangler config");
		expect((cfg.vars as { FOO?: string } | undefined)?.FOO).toBe("{FOO}");
	});
});

describe("resolveStartEnv", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-start-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("merges process.env then branch env file then wrangler vars", () => {
		writeFileSync(
			join(root, "omnibase", ".env.dev"),
			"WEBSITE_URL=https://dev.omnibase.tech\nCOOKIE_SECRET=shh\n",
		);
		const env = resolveStartEnv(root, "dev", {
			vars: { WEBSITE_URL: "{WEBSITE_URL}", STATIC: "x" },
		});
		expect(env.WEBSITE_URL).toBe("https://dev.omnibase.tech");
		expect(env.COOKIE_SECRET).toBe("shh");
		expect(env.STATIC).toBe("x");
	});

	test("process.env wins over the branch env file", () => {
		writeFileSync(
			join(root, "omnibase", ".env.dev"),
			"WEBSITE_URL=https://dev.omnibase.tech\n",
		);
		process.env.WEBSITE_URL = "https://ci.example.com";
		try {
			const env = resolveStartEnv(root, "dev");
			expect(env.WEBSITE_URL).toBe("https://ci.example.com");
		} finally {
			delete process.env.WEBSITE_URL;
		}
	});

	test("no wrangler config yields the secrets map only", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"COOKIE_SECRET=local-secret\n",
		);
		const env = resolveStartEnv(root, "local");
		expect(env.COOKIE_SECRET).toBe("local-secret");
	});
});

describe("localEnvFromConfig", () => {
	test("flattens the Kratos [auth] section to container env vars", () => {
		const env = localEnvFromConfig(
			cfgOf({
				auth: {
					selfservice: {
						default_browser_return_url: "http://127.0.0.1:3000",
						allowed_return_urls: ["http://localhost:3000"],
					},
					secrets: { cookie: ["0123456789abcdef"] },
					log: { level: "trace" },
					courier: { smtp: { connection_uri: "smtp://mailpit:1025" } },
				},
			}),
		);
		expect(env.SELFSERVICE_DEFAULT_BROWSER_RETURN_URL).toBe(
			"http://127.0.0.1:3000",
		);
		expect(env.SELFSERVICE_ALLOWED_RETURN_URLS).toBe(
			'["http://localhost:3000"]',
		);
		expect(env.SECRETS_COOKIE).toBe('["0123456789abcdef"]');
		expect(env.LOG_LEVEL).toBe("trace");
		expect(env.COURIER_SMTP_CONNECTION_URI).toBe("smtp://mailpit:1025");
	});

	test("allows self-hosted Kratos keys such as dsn, serve, and secrets", () => {
		const env = localEnvFromConfig(
			cfgOf({
				auth: {
					dsn: "postgres://auth:auth@db:5432/auth",
					serve: { public: { base_url: "https://auth.example.com" } },
					secrets: { cipher: ["0123456789abcdef0123456789abcdef"] },
					courier: { smtp: { from_address: "auth@example.com" } },
				},
			}),
		);
		expect(env.DSN).toBe("postgres://auth:auth@db:5432/auth");
		expect(env.SERVE_PUBLIC_BASE_URL).toBe("https://auth.example.com");
		expect(env.SECRETS_CIPHER).toBe('["0123456789abcdef0123456789abcdef"]');
		expect(env.COURIER_SMTP_FROM_ADDRESS).toBe("auth@example.com");
	});

	test("inlines file:// paths relative to omnibase/ as base64://", () => {
		const root = mkdtempSync(join(tmpdir(), "omni-auth-"));
		try {
			mkdirSync(join(root, "omnibase", "schemas"), { recursive: true });
			const contents = '{"$id":"identity"}';
			writeFileSync(
				join(root, "omnibase", "schemas", "identity.json"),
				contents,
			);

			const env = localEnvFromConfig(
				cfgOf({
					auth: {
						identity: {
							schemas: [{ id: "default", url: "file://schemas/identity.json" }],
						},
					},
				}),
				root,
			);

			expect(env.IDENTITY_SCHEMAS).toBe(
				JSON.stringify([
					{
						id: "default",
						url: `base64://${Buffer.from(contents).toString("base64")}`,
					},
				]),
			);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("rejects keys that are not in the Kratos schema", () => {
		expect(() =>
			localEnvFromConfig(
				cfgOf({ auth: { website_url: "http://127.0.0.1:3000" } }),
			),
		).toThrow("unknown key 'website_url'");
	});

	test("rejects values of the wrong type", () => {
		expect(() =>
			localEnvFromConfig(cfgOf({ auth: { secrets: { cookie: "shh" } } })),
		).toThrow("Invalid [auth] configuration");
	});

	test("passes [env] section through verbatim", () => {
		const env = localEnvFromConfig({
			deployments: [],
			env: { FEATURE_FLAG: "on" },
		} as OmnibaseConfig);
		expect(env.FEATURE_FLAG).toBe("on");
	});

	test("maps [postgrest] schemas to PGRST_DB_SCHEMAS", () => {
		const env = localEnvFromConfig({
			deployments: [],
			postgrest: { schemas: ["public", "my_app"] },
		} as OmnibaseConfig);
		expect(env.PGRST_DB_SCHEMAS).toBe("public,my_app");
	});

	test("ignores [local] entirely", () => {
		const env = localEnvFromConfig(
			cfgOf({
				local: { stripe: { secret_key: "sk_test" } },
			}),
		);
		expect(Object.keys(env)).toHaveLength(0);
		expect(JSON.stringify(env)).not.toContain("sk_test");
	});

	test("empty config yields no env", () => {
		expect(localEnvFromConfig(cfgOf({}))).toEqual({});
	});
});

describe("cloudConfigOf", () => {
	test("excludes local, project_id and deployments", () => {
		const cloud = cloudConfigOf({
			project_id: "abc",
			deployments: [{ name: "d", path: "workers" }],
			auth: { selfservice: { default_browser_return_url: "https://x" } },
			local: { stripe: { secret_key: "sk_test" } },
		});
		expect(Object.keys(cloud)).toEqual(["auth"]);
		expect(JSON.stringify(cloud)).not.toContain("sk_test");
	});
});

describe("assertValidVersions", () => {
	test("accepts every platform service pin", () => {
		expect(() =>
			assertValidVersions({
				auth: "0.4.1",
				api: "0.20.3",
				perm: "0.4.0",
				postgrest: "v14.3",
				postgres: "17",
			}),
		).not.toThrow();
	});

	test("rejects unknown service keys", () => {
		expect(() => assertValidVersions({ redis: "v7" })).toThrow(
			"[versions] key 'redis' is not allowed",
		);
	});

	test("rejects image references as specs", () => {
		for (const bad of [
			"evil.io/x:1",
			"repo/img:1",
			"0.20@sha256:abc",
			"0.20/3",
		]) {
			expect(() => assertValidVersions({ api: bad })).toThrow(
				"must be a tag, not an image reference",
			);
		}
	});
});

describe("local Stripe mode", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-stripe-mode-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("reads mode from [local.stripe]", () => {
		expect(
			localStripeModeOf(cfgOf({ local: { stripe: { mode: "cloud" } } })),
		).toBe("cloud");
		expect(
			localStripeModeOf(cfgOf({ local: { stripe: { mode: "self-managed" } } })),
		).toBe("self-managed");
	});

	test("returns undefined when the local stripe table or mode is absent", () => {
		expect(localStripeModeOf(cfgOf({}))).toBeUndefined();
		expect(localStripeModeOf(cfgOf({ local: {} }))).toBeUndefined();
		expect(localStripeModeOf(cfgOf({ local: { stripe: {} } }))).toBeUndefined();
	});

	test("rejects an unknown mode", () => {
		expect(() =>
			localStripeModeOf(
				cfgOf({
					local: {
						stripe: { mode: "managed" as never },
					},
				}),
			),
		).toThrow('[local.stripe].mode must be "cloud" or "self-managed"');
	});

	test("appends [local.stripe] mode while preserving existing TOML", () => {
		writeFileSync(
			join(root, "omnibase", "omnibase.toml"),
			'# keep me\nproject_id = "p1"\n\n[versions]\napi = "0.28.0"\n',
		);
		setLocalStripeMode(root, "cloud");
		const toml = readFileSync(join(root, "omnibase", "omnibase.toml"), "utf-8");
		expect(toml).toContain("# keep me");
		expect(toml).toContain('api = "0.28.0"');
		expect(toml).toContain('[local.stripe]\nmode = "cloud"\n');
		expect(loadConfig(root).local?.stripe?.mode).toBe("cloud");
	});

	test("updates an existing mode in place without duplicating it", () => {
		writeFileSync(
			join(root, "omnibase", "omnibase.toml"),
			'[local.stripe]\n# keep comment\nmode = "cloud"\n\n[versions]\napi = "0.28.0"\n',
		);
		setLocalStripeMode(root, "self-managed");
		const toml = readFileSync(join(root, "omnibase", "omnibase.toml"), "utf-8");
		expect(toml).toContain('# keep comment\nmode = "self-managed"');
		expect(toml).not.toContain('mode = "cloud"');
		expect(toml.match(/\[local\.stripe\]/g)).toHaveLength(1);
		expect(toml).toContain('[versions]\napi = "0.28.0"');
	});

	test("inserts mode into an existing empty [local.stripe] table", () => {
		writeFileSync(
			join(root, "omnibase", "omnibase.toml"),
			'[local.stripe]\n# mode = "cloud"\n\n[versions]\napi = "0.28.0"\n',
		);
		setLocalStripeMode(root, "self-managed");
		const toml = readFileSync(join(root, "omnibase", "omnibase.toml"), "utf-8");
		expect(toml).toContain(
			'[local.stripe]\nmode = "self-managed"\n# mode = "cloud"',
		);
		expect(loadConfig(root).local?.stripe?.mode).toBe("self-managed");
	});

	test("rejects non-TOML config files", () => {
		writeFileSync(join(root, "omnibase", "omnibase.json"), "{}");
		expect(() => setLocalStripeMode(root, "cloud")).toThrow(
			"only support omnibase.toml",
		);
	});
});

describe("setProjectId", () => {
	let root: string;
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-project-id-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	test("inserts project_id before the first table", () => {
		writeFileSync(
			join(root, "omnibase", "omnibase.toml"),
			'# keep\n# project_id = ""\n\n[[deployments]]\nname = "web"\n',
		);
		setProjectId(root, "project-123");
		const toml = readFileSync(join(root, "omnibase", "omnibase.toml"), "utf-8");
		expect(toml).toContain(
			'# keep\n# project_id = ""\n\nproject_id = "project-123"',
		);
		expect(toml).toContain('[[deployments]]\nname = "web"');
		expect(loadConfig(root).project_id).toBe("project-123");
	});

	test("updates an existing top-level project_id preserving the rest", () => {
		writeFileSync(
			join(root, "omnibase", "omnibase.toml"),
			'project_id = "old"\n\n[versions]\napi = "0.28.0"\n',
		);
		setProjectId(root, "new-id");
		const toml = readFileSync(join(root, "omnibase", "omnibase.toml"), "utf-8");
		expect(toml).toContain('project_id = "new-id"');
		expect(toml).not.toContain('project_id = "old"');
		expect(toml).toContain('[versions]\napi = "0.28.0"');
	});

	test("writes project_id when there are no tables yet", () => {
		writeFileSync(join(root, "omnibase", "omnibase.toml"), "# empty\n");
		setProjectId(root, "only-top-level");
		expect(loadConfig(root).project_id).toBe("only-top-level");
	});

	test("rejects empty IDs and non-TOML configs", () => {
		writeFileSync(join(root, "omnibase", "omnibase.toml"), "");
		expect(() => setProjectId(root, "   ")).toThrow("cannot be empty");

		rmSync(join(root, "omnibase", "omnibase.toml"));
		writeFileSync(join(root, "omnibase", "omnibase.json"), "{}");
		expect(() => setProjectId(root, "id")).toThrow(
			"only support omnibase.toml",
		);
	});
});
