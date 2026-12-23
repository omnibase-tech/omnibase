import { describe, expect, test } from "bun:test";
import { createHmac } from "node:crypto";
import {
	forwardEvent,
	parseSSE,
	type RelayConfig,
	readConfig,
	signStripePayload,
} from "./index";

function configOf(overrides: Partial<RelayConfig> = {}): RelayConfig {
	return {
		managedHostingUrl: "https://api.example.com",
		branchId: "branch-1",
		branchApiKey: "branch-key",
		forwardUrl: "http://app/hook",
		targets: [{ id: "default", url: "http://app/hook", events: ["*"] }],
		signingSecret: "whsec_test",
		port: 8090,
		maxAttempts: 3,
		attemptDelayMs: 1,
		reconnectMinMs: 1,
		reconnectMaxMs: 5,
		concurrency: 8,
		queueSize: 1024,
		...overrides,
	};
}

async function* chunks(values: string[]): AsyncGenerator<Uint8Array> {
	const encoder = new TextEncoder();
	for (const value of values) yield encoder.encode(value);
}

describe("readConfig", () => {
	test("reads env and applies defaults", () => {
		const config = readConfig({
			MANAGED_HOSTING_API_URL: "https://api.example.com/",
			MANAGED_BRANCH_ID: "branch-1",
			INTERNAL_SERVICE_TOKEN: "secret",
			STRIPE_WEBHOOK_SECRET: "whsec_1",
			WEBHOOK_FORWARD_URL:
				"http://host.docker.internal:3000/api/webhooks/stripe",
		});
		expect(config).toMatchObject({
			managedHostingUrl: "https://api.example.com",
			branchId: "branch-1",
			branchApiKey: "secret",
			forwardUrl: "http://host.docker.internal:3000/api/webhooks/stripe",
			signingSecret: "whsec_1",
			port: 8090,
		});
	});

	test("requires connection and signing env vars", () => {
		expect(() => readConfig({})).toThrow("MANAGED_HOSTING_API_URL");
		expect(() =>
			readConfig({
				MANAGED_HOSTING_API_URL: "https://api.example.com",
			}),
		).toThrow("MANAGED_BRANCH_ID");
		expect(() =>
			readConfig({
				MANAGED_HOSTING_API_URL: "https://api.example.com",
				MANAGED_BRANCH_ID: "branch-1",
			}),
		).toThrow("INTERNAL_SERVICE_TOKEN");
		expect(() =>
			readConfig({
				MANAGED_HOSTING_API_URL: "https://api.example.com",
				MANAGED_BRANCH_ID: "branch-1",
				INTERNAL_SERVICE_TOKEN: "secret",
				WEBHOOK_FORWARD_URL: "http://app/hook",
			}),
		).toThrow("STRIPE_WEBHOOK_SECRET");
	});
});

describe("signStripePayload", () => {
	test("matches Stripe's t.payload HMAC format", () => {
		const payload = '{"id":"evt_1"}';
		const timestamp = 1700000000;
		const expected = createHmac("sha256", "whsec_test")
			.update(`${timestamp}.${payload}`)
			.digest("hex");
		expect(signStripePayload(payload, "whsec_test", timestamp)).toBe(
			`t=${timestamp},v1=${expected}`,
		);
	});
});

describe("parseSSE", () => {
	test("parses events split across chunks and ignores comments", async () => {
		const events: string[] = [];
		for await (const event of parseSSE(
			chunks([
				": keepalive\n\n",
				'data: {"id":',
				'"evt_1"}\n\n',
				"data: line1\ndata: line2\n\n",
			]),
		)) {
			events.push(event);
		}
		expect(events).toEqual(['{"id":"evt_1"}', "line1\nline2"]);
	});
});

describe("forwardEvent", () => {
	test("signs and posts the raw event payload", async () => {
		let gotUrl = "";
		let gotSignature = "";
		let gotBody = "";
		const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
			gotUrl = String(input);
			gotSignature = String(new Headers(init?.headers).get("Stripe-Signature"));
			gotBody = String(init?.body);
			return new Response("ok", { status: 200 });
		}) as unknown as typeof fetch;
		const config = configOf();
		const ok = await forwardEvent(
			config,
			'{"id":"evt_1"}',
			fetchImpl,
			async () => {},
		);
		expect(ok).toBe(true);
		expect(gotUrl).toBe("http://app/hook");
		expect(gotBody).toBe('{"id":"evt_1"}');
		expect(gotSignature).toStartWith("t=");
		expect(gotSignature).toContain(",v1=");
	});

	test("retries failures and succeeds", async () => {
		let attempts = 0;
		const fetchImpl = (async () => {
			attempts++;
			if (attempts < 3) throw new Error("not ready");
			return new Response("ok", { status: 200 });
		}) as unknown as typeof fetch;
		expect(
			await forwardEvent(configOf(), "{}", fetchImpl, async () => {}),
		).toBe(true);
		expect(attempts).toBe(3);
	});

	test("does not retry non-retryable 4xx", async () => {
		let attempts = 0;
		const fetchImpl = (async () => {
			attempts++;
			return new Response("bad", { status: 400 });
		}) as unknown as typeof fetch;
		expect(
			await forwardEvent(configOf(), "{}", fetchImpl, async () => {}),
		).toBe(false);
		expect(attempts).toBe(1);
	});
});

test("runStream subscribes with branch auth and forwards events", async () => {
	const { runStream } = await import("./index");
	const streamController = new AbortController();
	const state = {
		connected: false,
		lastEventAt: null,
		forwarded: 0,
		failed: 0,
		dropped: 0,
	};
	let streamHeaders = new Headers();
	let forwardBody = "";
	let forwardSignature = "";
	let forwardUrl = "";
	const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
		const url = String(input);
		if (url.endsWith("/api/v1/webhooks/stripe/stream")) {
			streamHeaders = new Headers(init?.headers);
			const stream = new ReadableStream<Uint8Array>({
				start(controller) {
					controller.enqueue(
						new TextEncoder().encode('data: {"id":"evt_stream"}\n\n'),
					);
					controller.close();
				},
			});
			return new Response(stream, { status: 200 });
		}
		forwardUrl = url;
		forwardBody = String(init?.body);
		forwardSignature = String(
			new Headers(init?.headers).get("Stripe-Signature"),
		);
		streamController.abort();
		return new Response("ok", { status: 200 });
	}) as unknown as typeof fetch;

	await runStream(
		configOf({ managedHostingUrl: "http://managed" }),
		streamController.signal,
		state,
		fetchImpl,
		async () => {},
	);

	expect(streamHeaders.get("X-Api-Key")).toBe("branch-key");
	expect(streamHeaders.get("X-Branch-Id")).toBe("branch-1");
	expect(streamHeaders.get("Accept")).toBe("text/event-stream");
	expect(forwardUrl).toBe("http://app/hook");
	expect(forwardBody).toBe('{"id":"evt_stream"}');
	expect(forwardSignature).toContain("v1=");
	for (let i = 0; i < 50 && state.forwarded < 1; i++) {
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
	expect(state.forwarded).toBe(1);
});

test("routes events to matching webhook destinations only", async () => {
	const { runStream } = await import("./index");
	const controller = new AbortController();
	const state = {
		connected: false,
		lastEventAt: null,
		forwarded: 0,
		failed: 0,
		dropped: 0,
	};
	const forwardedUrls: string[] = [];
	const fetchImpl = (async (input: RequestInfo | URL) => {
		const url = String(input);
		if (url.endsWith("/api/v1/webhooks/stripe/stream")) {
			const stream = new ReadableStream<Uint8Array>({
				start(streamController) {
					streamController.enqueue(
						new TextEncoder().encode(
							'data: {"id":"evt_invoice","type":"invoice.paid"}\n\n',
						),
					);
					streamController.close();
				},
			});
			return new Response(stream, { status: 200 });
		}
		forwardedUrls.push(url);
		controller.abort();
		return new Response("ok", { status: 200 });
	}) as unknown as typeof fetch;

	await runStream(
		configOf({
			managedHostingUrl: "http://managed",
			targets: [
				{
					id: "subscriptions",
					url: "http://host.docker.internal:8912/stripe/webhook/subscriptions",
					events: ["customer.subscription.*"],
				},
				{
					id: "invoices",
					url: "http://host.docker.internal:8911/stripe/webhook/invoices",
					events: ["invoice.*"],
				},
			],
		}),
		controller.signal,
		state,
		fetchImpl,
		async () => {},
	);

	for (let i = 0; i < 50 && state.forwarded < 1; i++) {
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
	expect(forwardedUrls).toEqual([
		"http://host.docker.internal:8911/stripe/webhook/invoices",
	]);
	expect(state.forwarded).toBe(1);
});
