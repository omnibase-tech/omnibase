import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	loadLocalEnvironment,
	localApiIsReady,
	localNotRunningError,
	localPostgrestIsReady,
	waitForLocalApiReady,
	waitForLocalPostgrestReady,
} from "./environment";

describe("localApiIsReady", () => {
	const servers: Array<ReturnType<typeof Bun.serve>> = [];

	afterEach(() => {
		for (const server of servers) server.stop(true);
		servers.length = 0;
	});

	it("returns true when /health/ready responds ok", async () => {
		const server = Bun.serve({
			port: 0,
			fetch: () => new Response("ok"),
		});
		servers.push(server);

		expect(await localApiIsReady(`http://127.0.0.1:${server.port}`)).toBe(true);
	});

	it("returns false when nothing is listening", async () => {
		const server = Bun.serve({
			port: 0,
			fetch: () => new Response("ok"),
		});
		const url = `http://127.0.0.1:${server.port}`;
		server.stop(true);

		expect(await localApiIsReady(url, 200)).toBe(false);
	});

	it("returns false when the API is not ready", async () => {
		const server = Bun.serve({
			port: 0,
			fetch: () => new Response("starting", { status: 503 }),
		});
		servers.push(server);

		expect(await localApiIsReady(`http://127.0.0.1:${server.port}`)).toBe(
			false,
		);
	});
});

describe("localNotRunningError", () => {
	it("tells the user to run omnibase start", () => {
		expect(localNotRunningError().message).toContain("omnibase start");
	});
});

describe("waitForLocalApiReady", () => {
	it("retries until the readiness endpoint responds ok", async () => {
		let calls = 0;
		const server = Bun.serve({
			port: 0,
			fetch() {
				calls++;
				return new Response(null, { status: calls < 3 ? 503 : 200 });
			},
		});
		try {
			const ready = await waitForLocalApiReady(
				`http://127.0.0.1:${server.port}`,
				2_000,
				10,
			);
			expect(ready).toBe(true);
			expect(calls).toBeGreaterThanOrEqual(3);
		} finally {
			server.stop(true);
		}
	});

	it("returns false after the timeout", async () => {
		let calls = 0;
		const server = Bun.serve({
			port: 0,
			fetch() {
				calls++;
				return new Response(null, { status: 503 });
			},
		});
		try {
			const ready = await waitForLocalApiReady(
				`http://127.0.0.1:${server.port}`,
				100,
				20,
			);
			expect(ready).toBe(false);
			expect(calls).toBeGreaterThanOrEqual(1);
		} finally {
			server.stop(true);
		}
	});
});

describe("localPostgrestIsReady", () => {
	const servers: Array<ReturnType<typeof Bun.serve>> = [];

	afterEach(() => {
		for (const server of servers) server.stop(true);
		servers.length = 0;
	});

	it("returns true when the PostgREST root responds ok", async () => {
		const server = Bun.serve({
			port: 0,
			fetch: () => new Response("ok"),
		});
		servers.push(server);

		expect(await localPostgrestIsReady(`http://127.0.0.1:${server.port}`)).toBe(
			true,
		);
	});

	it("returns false while PostgREST is still loading", async () => {
		const server = Bun.serve({
			port: 0,
			fetch: () => new Response("starting", { status: 503 }),
		});
		servers.push(server);

		expect(await localPostgrestIsReady(`http://127.0.0.1:${server.port}`)).toBe(
			false,
		);
	});
});

describe("waitForLocalPostgrestReady", () => {
	it("retries until PostgREST responds ok", async () => {
		let calls = 0;
		const server = Bun.serve({
			port: 0,
			fetch() {
				calls++;
				return new Response(null, { status: calls < 3 ? 503 : 200 });
			},
		});
		try {
			const ready = await waitForLocalPostgrestReady(
				`http://127.0.0.1:${server.port}`,
				2_000,
				10,
			);
			expect(ready).toBe(true);
			expect(calls).toBeGreaterThanOrEqual(3);
		} finally {
			server.stop(true);
		}
	});
});

describe("loadLocalEnvironment", () => {
	let root: string;
	let savedApiUrl: string | undefined;
	let savedServiceKey: string | undefined;
	let savedStripeSecret: string | undefined;

	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "omni-local-environment-"));
		mkdirSync(join(root, "omnibase"), { recursive: true });
		savedApiUrl = process.env.OMNIBASE_API_URL;
		savedServiceKey = process.env.OMNIBASE_SERVICE_KEY;
		savedStripeSecret = process.env.STRIPE_SECRET_KEY;
		delete process.env.OMNIBASE_API_URL;
		delete process.env.OMNIBASE_SERVICE_KEY;
		delete process.env.STRIPE_SECRET_KEY;
	});

	afterEach(() => {
		rmSync(root, { recursive: true, force: true });
		if (savedApiUrl === undefined) delete process.env.OMNIBASE_API_URL;
		else process.env.OMNIBASE_API_URL = savedApiUrl;
		if (savedServiceKey === undefined) delete process.env.OMNIBASE_SERVICE_KEY;
		else process.env.OMNIBASE_SERVICE_KEY = savedServiceKey;
		if (savedStripeSecret === undefined) delete process.env.STRIPE_SECRET_KEY;
		else process.env.STRIPE_SECRET_KEY = savedStripeSecret;
	});

	it("defaults the local API URL and service key when env.local is empty", () => {
		writeFileSync(join(root, "omnibase", ".env.local"), "");

		const env = loadLocalEnvironment(root);

		expect(env.name).toBe("local");
		expect(env.omnibaseApiUrl).toBe("http://localhost:8080");
		expect(env.omnibaseServiceKey).toBe("VERY_SECRET_KEY");
	});

	it("defaults both values when env.local is missing", () => {
		const env = loadLocalEnvironment(root);

		expect(env.omnibaseApiUrl).toBe("http://localhost:8080");
		expect(env.omnibaseServiceKey).toBe("VERY_SECRET_KEY");
	});

	it("uses values from env.local", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"OMNIBASE_API_URL=http://localhost:9999\nOMNIBASE_SERVICE_KEY=custom-key\n",
		);

		const env = loadLocalEnvironment(root);

		expect(env.omnibaseApiUrl).toBe("http://localhost:9999");
		expect(env.omnibaseServiceKey).toBe("custom-key");
	});

	it("lets process env override env.local values", () => {
		writeFileSync(
			join(root, "omnibase", ".env.local"),
			"OMNIBASE_API_URL=http://localhost:9999\nOMNIBASE_SERVICE_KEY=file-key\n",
		);
		process.env.OMNIBASE_API_URL = "http://localhost:7000";
		process.env.OMNIBASE_SERVICE_KEY = "process-key";

		const env = loadLocalEnvironment(root);

		expect(env.omnibaseApiUrl).toBe("http://localhost:7000");
		expect(env.omnibaseServiceKey).toBe("process-key");
	});
});
