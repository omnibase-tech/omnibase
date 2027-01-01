# Local Setup

This is for running the full Omnibase stack **from this repo's own source** — the
local `apps/api/Dockerfile.dev` instead of the published image, stock `oryd/kratos`
for auth and `oryd/keto` for permissions, and the CLI straight from
`packages/cli/src` instead of a published npm install. If you just want to use Omnibase in your own project, see the
[self-host quickstart](https://docs.omnibase.tech/docs/guides/quickstart) instead.

## 1. Prerequisites

- [Bun](https://bun.sh)
- Docker Desktop (or a compatible engine) with Compose v2.20 or newer
- From the repo root: `bun install`

Go isn't required on your host — in `--mode dev` (below) `apps/api` builds and
hot-reloads (via `air`) inside its own container.

## 2. Link the CLI as `omnibase-l`

`packages/cli` isn't published or globally installed here, and its own `dev` script
(`bun src/index.ts`) already runs the CLI straight from TypeScript with no build step.
Wrap that in a small script on your `$PATH` named `omnibase-l` so it doesn't collide
with a real `omnibase` install:

```bash
# from the repo root
mkdir -p ~/.local/bin   # or any directory already on your $PATH
cat > ~/.local/bin/omnibase-l <<EOF
#!/usr/bin/env bash
exec bun "$(pwd)/packages/cli/src/index.ts" "\$@"
EOF
chmod +x ~/.local/bin/omnibase-l
```

Make sure `~/.local/bin` (or wherever you put it) is on your `$PATH`. Because this runs
live from `src/`, CLI changes take effect immediately — no rebuild, no relink.

Verify it works:

```bash
omnibase-l --version
```

## 3. Create `omnibase/.env.local`

The repo root already has `omnibase/omnibase.toml` — this repo is itself an Omnibase
project (`omnibase start` finds it by walking up for a directory literally named
`omnibase/`). `omnibase-l start` builds one effective env file from
`omnibase/.env.local` and uses it as Docker Compose's `--env-file`. The dashboard,
docs, and website dev servers run separately with `bun run dev` and read their own
environment files.

`omnibase/.env.local` is already gitignored (`.env.*` in the root `.gitignore`), so
it's safe to put real secrets in it.

Copy this in as a starting point:

```bash
# --- Core API ---
OMNIBASE_API_URL=http://localhost:8080
NEXT_PUBLIC_OMNIBASE_API_URL=http://localhost:8080
# The dashboard needs this to create and edit roles. It matches API_SERVICE_KEY.
OMNIBASE_SERVICE_KEY=VERY_SECRET_KEY

# --- Auth / cookies ---
# The dashboard hosts /auth/* (login, callback, etc.), so it's the "website"
# as far as the auth service is concerned. Run the dashboard dev server on :8787.
WEBSITE_URL=http://localhost:8787
NEXT_PUBLIC_WEBSITE_URL=http://localhost:8787
ALLOWED_RETURN_URLS=http://localhost:8787
COOKIE_DOMAIN=localhost
OMNIBASE_COOKIE_DOMAIN=localhost

# --- Secrets (docker-compose.base.yml already has working dev defaults for
# these; uncomment to override) ---
# COOKIE_SECRET=
# CIPHER_SECRET=
# JWT_SIGNING_KEY=
# JWT_SECRET=
# API_SERVICE_KEY=

# --- Managed hosting control plane (external, not self-hosted by this repo) ---
# Defaults to the hosted api.omnibase.tech if left unset. The dashboard's
# project/branch management pages need real access to this; the core BaaS
# stack (auth, rest-api, postgrest, etc.) does not.
# MANAGED_HOSTING_API_URL=
# NEXT_PUBLIC_MANAGED_HOSTING_API_URL=
# NEXT_PUBLIC_OMNIBASE_WORKER_URL=

# --- Optional: Stripe (leave blank unless testing billing) ---
# STRIPE_SECRET_KEY=
# STRIPE_PUBLISHABLE_KEY=
# STRIPE_WEBHOOK_SECRET=

# --- Google sign-in ---
# omnibase/omnibase.toml turns on Google sign-in, so `start` needs both of
# these. Without real keys, keep the values below: Google sign-in won't work,
# but everything else (email/password auth, etc.) will.
GOOGLE_CLIENT_ID=not-set
GOOGLE_CLIENT_SECRET=not-set
```

## 4. Start everything

```bash
omnibase-l start --mode dev --build   # first run — builds local images
omnibase-l start --mode dev           # subsequent runs
```

`--mode dev` builds `rest-api` from `apps/api/Dockerfile.dev` (hot-reloads via
`air`) — from this repo's source, not the pulled image. `auth` and
`auth-migrate` use the stock `oryd/kratos:v25.4.0` image, and `permissions` and
`permissions-migrate` use `oryd/keto:v25.4.0`.

`omnibase-l start` only starts the Docker control-plane containers. Start the repo's frontend dev servers separately:

```bash
(cd apps/dashboard && bun run dev)   # http://localhost:8787
(cd apps/docs && bun run dev)        # http://localhost:8788
(cd apps/website && bun run dev)     # http://localhost:8789
```

This brings up:

| Service                 | URL                                           |
| ----------------------- | --------------------------------------------- |
| REST API                | http://localhost:8080                         |
| Auth                    | http://localhost:4433 (public), :4434 (admin) |
| Permissions             | internal only                                 |
| PostgREST               | http://localhost:8080/api/v1/rest             |
| Postgres                | localhost:5432                                |
| PgBouncer               | localhost:6432                                |
| Adminer                 | http://localhost:8081                         |
| Mailpit (SMTP inbox UI) | http://localhost:8025                         |
| RustFS (S3-compatible)  | http://localhost:9000 (API), :9001 (console)  |

The frontend dev servers are not Docker containers and are not spawned by
`omnibase-l start`; run each with `bun run dev` as shown above.

Stop everything with:

```bash
omnibase-l stop
```

## 5. Verify

```bash
curl http://localhost:8080/health
```

Then open http://localhost:8787 — the dashboard should load without `OMNIBASE_API_URL`
undefined-env errors.
