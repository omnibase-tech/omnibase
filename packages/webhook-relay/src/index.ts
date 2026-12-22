import { createHmac } from "node:crypto";
import { createServer, type Server } from "node:http";

export interface ForwardTarget {
	id?: string;
	url: string;
	events: string[];
}

export interface RelayConfig {
	managedHostingUrl: string;
	branchId: string;
	branchApiKey: string;
	forwardUrl: string;
	targets: ForwardTarget[];
	signingSecret: string;
	port: number;
	maxAttempts: number;
	attemptDelayMs: number;
	reconnectMinMs: number;
	reconnectMaxMs: number;
	concurrency: number;
	queueSize: number;
}

interface RelayState {
	connected: boolean;
	lastEventAt: string | null;
	forwarded: number;
	failed: number;
	dropped: number;
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): RelayConfig {
	const managedHostingUrl = (env.MANAGED_HOSTING_API_URL ?? "").replace(
		/\/+$/,
		"",
	);
	const branchId = env.MANAGED_BRANCH_ID ?? "";
	const branchApiKey = env.INTERNAL_SERVICE_TOKEN ?? "";
	const forwardUrl = (env.WEBHOOK_FORWARD_URL ?? "").trim();
	const targetsRaw = (env.WEBHOOK_FORWARD_TARGETS ?? "").trim();
	const signingSecret = env.STRIPE_WEBHOOK_SECRET ?? "";
	if (!managedHostingUrl)
		throw new Error("MANAGED_HOSTING_API_URL is required");
	if (!branchId) throw new Error("MANAGED_BRANCH_ID is required");
	if (!branchApiKey) throw new Error("INTERNAL_SERVICE_TOKEN is required");
	let targets: ForwardTarget[] = [];
	if (targetsRaw) {
		try {
			const parsed = JSON.parse(targetsRaw) as unknown;
			if (!Array.isArray(parsed)) throw new Error("not an array");
			targets = parsed
				.filter(
					(item): item is Record<string, unknown> =>
						typeof item === "object" &&
						item !== null &&
						typeof (item as Record<string, unknown>).url === "string",
				)
				.map((item) => ({
					id: typeof item.id === "string" ? item.id : undefined,
					url: String(item.url),
					events:
						Array.isArray(item.events) &&
						item.events.some((event) => typeof event === "string")
							? item.events.filter(
									(event): event is string => typeof event === "string",
								)
							: ["*"],
				}));
		} catch (error) {
			throw new Error(
				`WEBHOOK_FORWARD_TARGETS must be valid JSON: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}
	if (targets.length === 0 && forwardUrl) {
		targets = [{ id: "default", url: forwardUrl, events: ["*"] }];
	}
	if (targets.length === 0) {
		throw new Error(
			"WEBHOOK_FORWARD_URL or WEBHOOK_FORWARD_TARGETS is required",
		);
	}
	if (!signingSecret) throw new Error("STRIPE_WEBHOOK_SECRET is required");
	const port = Number.parseInt(env.PORT ?? "8090", 10);
	return {
		managedHostingUrl,
		branchId,
		branchApiKey,
		forwardUrl: forwardUrl || targets[0].url,
		targets,
		signingSecret,
		port: Number.isFinite(port) && port > 0 ? port : 8090,
		maxAttempts: Number.parseInt(env.WEBHOOK_RELAY_ATTEMPTS ?? "3", 10) || 3,
		attemptDelayMs:
			Number.parseInt(env.WEBHOOK_RELAY_RETRY_MS ?? "200", 10) || 200,
		reconnectMinMs:
			Number.parseInt(env.WEBHOOK_RELAY_RECONNECT_MIN_MS ?? "250", 10) || 250,
		reconnectMaxMs:
			Number.parseInt(env.WEBHOOK_RELAY_RECONNECT_MAX_MS ?? "5000", 10) || 5000,
		concurrency: Number.parseInt(env.WEBHOOK_RELAY_CONCURRENCY ?? "8", 10) || 8,
		queueSize:
			Number.parseInt(env.WEBHOOK_RELAY_QUEUE_SIZE ?? "1024", 10) || 1024,
	};
}

export function signStripePayload(
	payload: string,
	secret: string,
	timestamp = Math.floor(Date.now() / 1000),
): string {
	const digest = createHmac("sha256", secret)
		.update(`${timestamp}.${payload}`)
		.digest("hex");
	return `t=${timestamp},v1=${digest}`;
}

export async function* parseSSE(
	stream: AsyncIterable<Uint8Array>,
): AsyncGenerator<string> {
	const decoder = new TextDecoder();
	let buffer = "";
	let dataLines: string[] = [];

	const dispatch = (): string | null => {
		if (dataLines.length === 0) return null;
		const value = dataLines.join("\n");
		dataLines = [];
		return value;
	};

	const processLine = (rawLine: string): string | null => {
		const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
		if (line === "") return dispatch();
		if (line.startsWith(":")) return null;
		const colon = line.indexOf(":");
		const field = colon === -1 ? line : line.slice(0, colon);
		let value = colon === -1 ? "" : line.slice(colon + 1);
		if (value.startsWith(" ")) value = value.slice(1);
		if (field === "data") dataLines.push(value);
		return null;
	};

	for await (const chunk of stream) {
		buffer += decoder.decode(chunk, { stream: true });
		let newline = buffer.indexOf("\n");
		while (newline !== -1) {
			const line = buffer.slice(0, newline);
			buffer = buffer.slice(newline + 1);
			const emitted = processLine(line);
			if (emitted !== null) yield emitted;
			newline = buffer.indexOf("\n");
		}
	}
	buffer += decoder.decode();
	if (buffer.length > 0) {
		const emitted = processLine(buffer);
		if (emitted !== null) yield emitted;
	}
	const finalEvent = dispatch();
	if (finalEvent !== null) yield finalEvent;
}

export async function forwardEvent(
	config: RelayConfig,
	payload: string,
	fetchImpl: typeof fetch = fetch,
	sleep: (ms: number) => Promise<void> = defaultSleep,
	parentSignal?: AbortSignal,
	targetUrl = config.forwardUrl,
): Promise<boolean> {
	const signature = signStripePayload(payload, config.signingSecret);
	for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
		if (parentSignal?.aborted) return false;
		try {
			const timeout = AbortSignal.timeout(10_000);
			const occupied = parentSignal
				? AbortSignal.any([parentSignal, timeout])
				: timeout;
			const response = await fetchImpl(targetUrl, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Stripe-Signature": signature,
				},
				body: payload,
				signal: occupied,
			});
			if (response.ok) {
				await response.body?.cancel();
				return true;
			}
			await response.body?.cancel();
			if (
				response.status >= 400 &&
				response.status < 500 &&
				response.status !== 429
			) {
				log("warn", "webhook_relay.forward_rejected", {
					status: response.status,
					attempt,
				});
				return false;
			}
			log("warn", "webhook_relay.forward_retry", {
				status: response.status,
				attempt,
			});
		} catch (error) {
			log("warn", "webhook_relay.forward_failed", {
				attempt,
				error: error instanceof Error ? error.message : String(error),
			});
		}
		if (attempt < config.maxAttempts)
			await sleep(config.attemptDelayMs * attempt);
	}
	log("error", "webhook_relay.forward_dropped", {
		attempts: config.maxAttempts,
	});
	return false;
}

function matchesEvent(patterns: string[], eventType: string): boolean {
	if (!eventType) return patterns.includes("*");
	return patterns.some((pattern) => {
		if (pattern === "*" || pattern === eventType) return true;
		if (!pattern.includes("*")) return false;
		const escaped = pattern
			.split("*")
			.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
			.join(".*");
		return new RegExp(`^${escaped}$`).test(eventType);
	});
}

export class ForwardDispatcher {
	private readonly queue: Array<{ payload: string; url: string }> = [];
	private active = 0;
	private closed = false;

	constructor(
		private readonly config: RelayConfig,
		private readonly state: RelayState,
		private readonly fetchImpl: typeof fetch,
		private readonly sleep: (ms: number) => Promise<void>,
		private readonly signal: AbortSignal,
	) {}

	enqueue(payload: string): boolean {
		if (this.closed || this.signal.aborted) return false;
		let eventType = "";
		try {
			const parsed = JSON.parse(payload) as { type?: unknown };
			if (typeof parsed.type === "string") eventType = parsed.type;
		} catch {
			eventType = "";
		}
		const targets = this.config.targets.filter((target) =>
			matchesEvent(target.events, eventType),
		);
		if (targets.length === 0) return true;
		let enqueued = false;
		for (const target of targets) {
			if (this.queue.length >= this.config.queueSize) {
				this.state.dropped++;
				log("warn", "webhook_relay.queue_full", {
					queue_size: this.config.queueSize,
					dropped: this.state.dropped,
					target_id: target.id,
				});
				continue;
			}
			this.queue.push({ payload, url: target.url });
			enqueued = true;
		}
		if (enqueued) this.pump();
		return enqueued;
	}

	close(): void {
		this.closed = true;
		this.queue.length = 0;
	}

	private pump(): void {
		while (
			!this.closed &&
			this.active < this.config.concurrency &&
			this.queue.length > 0
		) {
			const job = this.queue.shift();
			if (job === undefined) break;
			this.active++;
			void forwardEvent(
				this.config,
				job.payload,
				this.fetchImpl,
				this.sleep,
				this.signal,
				job.url,
			)
				.then((delivered) => {
					if (delivered) this.state.forwarded++;
					else if (!this.signal.aborted) this.state.failed++;
				})
				.catch((error) => {
					this.state.failed++;
					log("error", "webhook_relay.forward_error", {
						error: error instanceof Error ? error.message : String(error),
					});
				})
				.finally(() => {
					this.active--;
					this.pump();
				});
		}
	}
}

export async function runStream(
	config: RelayConfig,
	signal: AbortSignal,
	state: RelayState,
	fetchImpl: typeof fetch = fetch,
	sleep: (ms: number) => Promise<void> = defaultSleep,
): Promise<void> {
	let backoff = config.reconnectMinMs;
	const dispatcher = new ForwardDispatcher(
		config,
		state,
		fetchImpl,
		sleep,
		signal,
	);
	const streamUrl = `${config.managedHostingUrl}/api/v1/webhooks/stripe/stream`;
	while (!signal.aborted) {
		try {
			const response = await fetchImpl(streamUrl, {
				headers: {
					Accept: "text/event-stream",
					"X-API-Key": config.branchApiKey,
					"X-Branch-Id": config.branchId,
				},
				signal,
			});
			if (!response.ok || !response.body) {
				throw new Error(`stream HTTP ${response.status}`);
			}
			state.connected = true;
			backoff = config.reconnectMinMs;
			log("info", "webhook_relay.stream_connected", {
				branch_id: config.branchId,
			});
			for await (const payload of parseSSE(
				response.body as AsyncIterable<Uint8Array>,
			)) {
				if (signal.aborted) break;
				state.lastEventAt = new Date().toISOString();
				dispatcher.enqueue(payload);
			}
		} catch (error) {
			if (signal.aborted) break;
			log("warn", "webhook_relay.stream_disconnected", {
				error: error instanceof Error ? error.message : String(error),
				retry_in_ms: backoff,
			});
		} finally {
			state.connected = false;
		}
		if (signal.aborted) break;
		await waitWithAbort(sleep(backoff), signal);
		backoff = Math.min(backoff * 2, config.reconnectMaxMs);
	}
	dispatcher.close();
}

function waitWithAbort(
	promise: Promise<void>,
	signal: AbortSignal,
): Promise<void> {
	if (signal.aborted) return Promise.resolve();
	return new Promise((resolve) => {
		const done = () => {
			signal.removeEventListener("abort", done);
			resolve();
		};
		signal.addEventListener("abort", done, { once: true });
		void promise.finally(done);
	});
}

export function startHealthServer(port: number, state: RelayState): Server {
	const server = createServer((request, response) => {
		if (request.url === "/health") {
			response.writeHead(200, { "Content-Type": "application/json" });
			response.end(JSON.stringify({ status: "ok", ...state }));
			return;
		}
		if (request.url === "/ready") {
			const ready = state.connected;
			response.writeHead(ready ? 200 : 503, {
				"Content-Type": "application/json",
			});
			response.end(
				JSON.stringify({
					status: ready ? "ready" : "disconnected",
					...state,
				}),
			);
			return;
		}
		response.writeHead(404);
		response.end();
	});
	server.listen(port, "0.0.0.0");
	return server;
}

function defaultSleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function log(
	level: string,
	message: string,
	fields: Record<string, unknown> = {},
): void {
	process.stderr.write(
		`${JSON.stringify({ level, message, ...fields, timestamp: new Date().toISOString() })}\n`,
	);
}

async function main(): Promise<void> {
	const config = readConfig();
	const state: RelayState = {
		connected: false,
		lastEventAt: null,
		forwarded: 0,
		failed: 0,
		dropped: 0,
	};
	const server = startHealthServer(config.port, state);
	const abort = new AbortController();
	const stop = (): void => {
		abort.abort();
		server.close();
	};
	process.once("SIGTERM", stop);
	process.once("SIGINT", stop);
	log("info", "webhook_relay.starting", {
		branch_id: config.branchId,
		forward_url: config.forwardUrl,
		port: config.port,
	});
	await runStream(config, abort.signal, state);
	server.close();
}

if (import.meta.main) {
	main().catch((error) => {
		log("error", "webhook_relay.fatal", {
			error: error instanceof Error ? error.message : String(error),
		});
		process.exit(1);
	});
}
