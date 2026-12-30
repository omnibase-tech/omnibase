import { expect, test } from "bun:test";
import { dropManagedAuthSecrets, stripUnresolvedOidcProviders } from "./config";

test("stripUnresolvedOidcProviders drops providers with unresolved credentials", () => {
	const payload = {
		auth: {
			selfservice: {
				default_browser_return_url: "https://example.com",
				methods: {
					oidc: {
						config: {
							providers: [
								{
									provider: "google",
									client_id: "{GOOGLE_CLIENT_ID}",
									client_secret: "{GOOGLE_CLIENT_SECRET}",
								},
								{
									provider: "github",
									client_id: "gh",
									client_secret: "secret",
								},
							],
						},
					},
				},
			},
		},
	};

	expect(stripUnresolvedOidcProviders(payload)).toEqual(["google"]);
	expect(payload.auth.selfservice.methods.oidc.config.providers).toEqual([
		{ provider: "github", client_id: "gh", client_secret: "secret" },
	]);
});

test("stripUnresolvedOidcProviders removes providers when none remain", () => {
	const payload = {
		auth: {
			selfservice: {
				methods: {
					oidc: {
						config: {
							providers: [
								{ provider: "google", client_id: "{GOOGLE_CLIENT_ID}" },
							],
						},
					},
				},
			},
		},
	};

	expect(stripUnresolvedOidcProviders(payload)).toEqual(["google"]);
	expect("providers" in payload.auth.selfservice.methods.oidc.config).toBe(
		false,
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
