import { describe, expect, test } from "bun:test";
import {
	assertAuthWebsite,
	requireAuthWebsiteUrl,
	withAuthWebsiteUrl,
} from "./auth-website";
import type { OmnibaseConfig } from "./config";

const branch = {
	envName: "main",
	apiUrl: "https://my-project-abc.omnibase-projects.app",
};

const config: OmnibaseConfig = {
	deployments: [{ name: "docs" }, { name: "web", port: 4000, auth: true }],
	auth: { selfservice: { default_browser_return_url: "{AUTH_WEBSITE_URL}" } },
};

const unmarked: OmnibaseConfig = { ...config, deployments: [{ name: "web" }] };

describe("auth website", () => {
	test("comes from the deployment with auth = true", () => {
		expect(requireAuthWebsiteUrl(config, {}, branch)).toBe(
			"https://my-project-abc-web.omnibase-workers.app",
		);
		expect(
			requireAuthWebsiteUrl(config, {}, { ...branch, workerDomain: ".x.dev" }),
		).toBe("https://my-project-abc-web.x.dev");
		expect(requireAuthWebsiteUrl(config, {}, { envName: "local" })).toBe(
			"http://127.0.0.1:4000",
		);
	});

	test("AUTH_WEBSITE_URL wins over the config", () => {
		const secrets = { AUTH_WEBSITE_URL: "https://app.example.com/" };
		expect(requireAuthWebsiteUrl(config, secrets, branch)).toBe(
			"https://app.example.com",
		);
		expect(requireAuthWebsiteUrl(unmarked, secrets, branch)).toBe(
			"https://app.example.com",
		);
		expect(withAuthWebsiteUrl(config, secrets, branch)).toEqual({
			AUTH_WEBSITE_URL: "https://app.example.com",
		});
	});

	test("a single deployment still has to be marked", () => {
		expect(() => assertAuthWebsite(unmarked, {}, "main")).toThrow(
			"auth = true",
		);
		expect(() => withAuthWebsiteUrl(unmarked, {}, branch)).toThrow(
			"auth = true",
		);
	});

	test("projects that never use it don't need it", () => {
		expect(withAuthWebsiteUrl({ deployments: [] }, { A: "1" }, branch)).toEqual(
			{ A: "1" },
		);
	});

	test("two marked deployments are refused", () => {
		const both = {
			deployments: [
				{ name: "web", auth: true },
				{ name: "admin", auth: true },
			],
		};
		expect(() => requireAuthWebsiteUrl(both, {}, branch)).toThrow(
			"web, admin all do",
		);
	});
});
