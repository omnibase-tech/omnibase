# Omnibase

This project uses Omnibase, an open-source backend for authentication, multi-tenancy, permissions, storage, payments, email, and edge workers.

## What Omnibase offers

- **Auth** — sessions, identities, OIDC login, API keys, and tenant switching.
- **Multi-tenancy** — tenants, invitations, and tenant isolation.
- **Permissions** — role-based access control with relationship-based policies.
- **Database** — Postgres with a Prisma schema, SQL migrations, RLS, and type generation.
- **Storage** — S3-compatible uploads, downloads, and public objects. Paths are bucket-wide; prefix them with the tenant ID.
- **Payments** — Stripe checkout, invoices, subscriptions, metered usage, and customer portal.
- **Email** — templates, send APIs, and senders and custom domains for each tenant.
- **Workers** — hosting for JavaScript and TypeScript apps on Cloudflare Workers, such as Next.js, Hono, and Vite. Only code, static assets, and `[vars]` are supported. KV, D1, R2 bindings, Durable Objects, Queues, Cron Triggers, and other Cloudflare bindings stop the deploy. The deployment `path` in `omnibase/omnibase.toml` points at the worker directory, which can be the whole application.
- **Managed hosting** — branches, domains, environment variables, and deploys through the omnibase CLI.
- **SDKs** — `@omnibase/sdk` and `@omnibase/shadcn`.

## Project layout

- `omnibase/omnibase.toml` — project and deployment configuration
- `omnibase/.env.local` — local secrets
- `omnibase/db/` — Prisma schema, migrations, and RLS policies
- `omnibase/permissions/` — RBAC namespaces
- `omnibase/auth/` — Kratos identity schema and OIDC mappers
- `omnibase/email/` — email templates
- `omnibase/stripe/` — Stripe product configuration
- `omnibase/workers/` — sample worker deployment
- Application code — wherever the deployment `path` points in `omnibase/omnibase.toml`; this can be the whole project, not only a directory inside `omnibase/`.

## Documentation

Do not guess Omnibase APIs or configuration. Query the current docs with the CLI:

```bash
omnibase docs list                        # latest docs pages
omnibase docs search "storage upload"     # ranked results with snippets
omnibase docs get guides/storage          # full markdown page
omnibase docs get /api/latest/storage/uploadFile
omnibase docs search "tenant jwt" --json  # agent-friendly output
```

Results are cached for one hour; add `--refresh` to bypass the cache. Set `OMNIBASE_DOCS_URL` to use a different docs deployment.
