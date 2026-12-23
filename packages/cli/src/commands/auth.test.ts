import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import * as os from "node:os";
import { join } from "node:path";
import type { Server } from "bun";
import { getCredentialsPath, loadCredentials } from "../utils/credentials";
import {
	authenticate,
	CREATE_KEY_URL,
	type LoginDeps,
	promptForApiKey,
} from "./auth";

const VALID_KEY = "sk_live_valid";

let home: string;
let homedirSpy: ReturnType<typeof spyOn>;
let server: Server;
let url: string;

beforeEach(() => {
	home = mkdtempSync(join(os.tmpdir(), "omni-auth-"));
	homedirSpy = spyOn(os, "homedir").mockReturnValue(home);
	server = Bun.serve({
		port: 0,
		fetch(req) {
			if (req.headers.get("authorization") !== `Bearer ${VALID_KEY}`) {
				return Response.json({ error: "invalid api key" }, { status: 401 });
			}
			return Response.json({
				data: {
					tenant_id: "tenant_1",
					tenant_name: "Acme",
					key_name: "Laptop",
					key_prefix: "sk_live_va",
					api_key_id: "key_1",
				},
			});
		},
	});
	url = `http://127.0.0.1:${server.port}`;
});

afterEach(() => {
	server.stop(true);
	homedirSpy.mockRestore();
	rmSync(home, { recursive: true, force: true });
});

function fakeDeps(pasted: string) {
	const opened: string[] = [];
	const logs: string[] = [];
	let prompted = 0;
	const deps: LoginDeps = {
		openBrowser: async (u) => opened.push(u),
		promptApiKey: async () => {
			prompted++;
			return pasted;
		},
		log: (m) => logs.push(m),
	};
	return { deps, opened, logs, prompted: () => prompted };
}

test("CREATE_KEY_URL points at the dashboard create key dialog", () => {
	expect(CREATE_KEY_URL).toBe(
		"https://dashboard.omnibase.tech/settings?create_key=true&permissions=all",
	);
});

test("authenticate without a key opens and prints the link, then saves the pasted key", async () => {
	const fake = fakeDeps(`  ${VALID_KEY}\n`);

	const profileName = await authenticate(undefined, { url }, fake.deps);

	expect(fake.opened).toEqual([CREATE_KEY_URL]);
	expect(fake.logs.some((l) => l.includes(CREATE_KEY_URL))).toBe(true);
	expect(fake.prompted()).toBe(1);
	expect(profileName).toBe("acme-laptop");

	const credentials = loadCredentials();
	expect(credentials.active_profile).toBe("acme-laptop");
	expect(credentials.profiles["acme-laptop"].api_key).toBe(VALID_KEY);
	expect(credentials.profiles["acme-laptop"].api_key_id).toBe("key_1");
	expect(credentials.profiles["acme-laptop"].managed_hosting_url).toBe(url);
});

test("authenticate with a key skips the browser and prompt", async () => {
	const fake = fakeDeps("unused");

	await authenticate(VALID_KEY, { url, name: "work" }, fake.deps);

	expect(fake.opened).toEqual([]);
	expect(fake.prompted()).toBe(0);
	expect(loadCredentials().active_profile).toBe("work");
});

test("promptForApiKey still asks for the key when the browser fails to open", async () => {
	const fake = fakeDeps(VALID_KEY);
	fake.deps.openBrowser = async () => {
		throw new Error("no browser");
	};

	await expect(promptForApiKey(fake.deps)).resolves.toBe(VALID_KEY);
	expect(fake.logs.some((l) => l.includes(CREATE_KEY_URL))).toBe(true);
});

test("promptForApiKey rejects an empty paste", async () => {
	const fake = fakeDeps("   ");

	await expect(promptForApiKey(fake.deps)).rejects.toThrow(
		"No API key provided",
	);
});

test("authenticate with an empty paste saves no profile", async () => {
	const fake = fakeDeps("");

	await expect(authenticate(undefined, { url }, fake.deps)).rejects.toThrow();
	expect(existsSync(getCredentialsPath())).toBe(false);
});

test("authenticate with an invalid pasted key saves no profile", async () => {
	const fake = fakeDeps("sk_live_wrong");

	await expect(authenticate(undefined, { url }, fake.deps)).rejects.toThrow();
	expect(existsSync(getCredentialsPath())).toBe(false);
});
