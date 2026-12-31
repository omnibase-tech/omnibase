import { expect, test } from "bun:test";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { dropManagedAuthSecrets, resolveCloudConfig } from "./config";

function withProject(
	toml: string,
	branchEnv: string,
	run: (root: string) => void,
): void {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "omnibase-config-"));
	try {
		fs.mkdirSync(path.join(root, "omnibase"));
		fs.writeFileSync(path.join(root, "omnibase", "omnibase.toml"), toml);
		fs.writeFileSync(path.join(root, "omnibase", ".env.unit"), branchEnv);
		run(root);
	} finally {
		fs.rmSync(root, { recursive: true, force: true });
	}
}

const unitEnv = { name: "unit", omnibaseApiUrl: "https://a-b.example.com" };

const googleToml = (enabled: boolean) => `
project_id = "p"

[auth.secrets]
cookie = ["{UNIT_COOKIE}"]

[auth.selfservice.flows.login]
ui_url = "{UNIT_WEBSITE_URL}/auth/login"

[auth.selfservice.methods.oidc]
enabled = ${enabled}

[[auth.selfservice.methods.oidc.config.providers]]
id = "google"
client_id = "{UNIT_GOOGLE_ID}"
`;

test("resolveCloudConfig lists every setting with no value", () => {
	withProject(googleToml(true), "", (root) => {
		expect(() => resolveCloudConfig(root, unitEnv)).toThrow(
			/UNIT_WEBSITE_URL[\s\S]*UNIT_GOOGLE_ID[\s\S]*omnibase\/\.env\.unit/,
		);
	});
});

test("resolveCloudConfig ignores a provider that is turned off and secrets the branch owns", () => {
	withProject(
		googleToml(false),
		"UNIT_WEBSITE_URL=https://app.example.com\n",
		(root) => {
			const config = JSON.stringify(resolveCloudConfig(root, unitEnv));
			expect(config).toContain("https://app.example.com/auth/login");
			expect(config).not.toContain("UNIT_");
		},
	);
});

test("dropManagedAuthSecrets keeps the rest of the auth settings", () => {
	const payload = {
		auth: {
			secrets: { cookie: ["{COOKIE_SECRET}"], cipher: ["{CIPHER_SECRET}"] },
			session: { lifespan: "24h" },
		},
	};

	dropManagedAuthSecrets(payload);

	expect(payload).toEqual({ auth: { session: { lifespan: "24h" } } } as never);
});
