# @omnibase/webhook-relay

Framework-agnostic container that receives Stripe events from an Omnibase managed local branch stream (SSE) and forwards them to local app webhook endpoints.

Used by local cloud Stripe mode (`[local.stripe].mode = "cloud"`) under the `managed-stripe` Compose profile.

## Behavior

- Connects to `GET {MANAGED_HOSTING_API_URL}/api/v1/webhooks/stripe/stream` using the branch credentials.
- Parses each Stripe event and routes it to every target whose `events` patterns match the event `type` (exact names or `*` wildcards such as `invoice.*` or `*`). Events matching no target are ignored.
- Forwards each delivery with `POST` to the target URL, signing the raw payload with `Stripe-Signature: t=...,v1=...` using `STRIPE_WEBHOOK_SECRET`.
- Forwarding is bounded fire-and-forget: stream reading is never blocked by slow downstreams; retries are bounded and overflow increments the `dropped` counter.
- On SIGTERM/SIGINT the stream aborts, queued deliveries are dropped, and the health server closes.

## Environment variables

### Required connection settings

| Variable                  | Description                                                          |
| ------------------------- | -------------------------------------------------------------------- |
| `MANAGED_HOSTING_API_URL` | Managed hosting base URL (same value as the branch API uses)         |
| `MANAGED_BRANCH_ID`       | Local branch ID                                                      |
| `INTERNAL_SERVICE_TOKEN`  | Branch internal service token / API key                              |
| `STRIPE_WEBHOOK_SECRET`   | Signing secret used to sign forwarded events and verified by the app |

### Forward destinations

At least one of these is required:

| Variable                  | Description                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `WEBHOOK_FORWARD_TARGETS` | JSON array of targets: `[{"id":"invoices","url":"http://host.docker.internal:8911/stripe/webhook/invoices","events":["invoice.*"]}]` |
| `WEBHOOK_FORWARD_URL`     | Single fallback destination when `WEBHOOK_FORWARD_TARGETS` is unset (routes all events)                                              |

The CLI derives these from `webhooks[].url` and `webhooks[].events` in `omnibase/stripe/*.config.json`, expands `${VAR}` from `omnibase/.env.local`, and rewrites loopback hosts to `host.docker.internal`.

### Runtime and tuning

| Variable                         | Default | Description                                          |
| -------------------------------- | ------- | ---------------------------------------------------- |
| `PORT`                           | `8090`  | Health HTTP server port                              |
| `WEBHOOK_RELAY_ATTEMPTS`         | `3`     | Max forward attempts per delivery                    |
| `WEBHOOK_RELAY_RETRY_MS`         | `200`   | Base retry delay; multiplied by attempt number       |
| `WEBHOOK_RELAY_RECONNECT_MIN_MS` | `250`   | Initial SSE reconnect backoff                        |
| `WEBHOOK_RELAY_RECONNECT_MAX_MS` | `5000`  | Max SSE reconnect backoff                            |
| `WEBHOOK_RELAY_CONCURRENCY`      | `8`     | Max concurrent forward requests                      |
| `WEBHOOK_RELAY_QUEUE_SIZE`       | `1024`  | Max queued deliveries; overflow drops new deliveries |

## Endpoints

| Endpoint      | Status                                | Description                                                            |
| ------------- | ------------------------------------- | ---------------------------------------------------------------------- |
| `GET /health` | `200`                                 | Process liveness; includes counters and connection state               |
| `GET /ready`  | `200` when connected, `503` otherwise | Readiness; returns `disconnected` when the SSE stream is not connected |

Both return JSON with `status`, `connected`, `lastEventAt`, `forwarded`, `failed`, and `dropped`.

## Running locally

The CLI/Compose stack starts this container automatically for local cloud Stripe. To build it directly:

```bash
docker build -f packages/webhook-relay/Dockerfile -t ghcr.io/omnibase-tech/webhook-relay:dev .
```

For local repository development:

```bash
cd packages/webhook-relay
bun test
bun run typecheck
```
