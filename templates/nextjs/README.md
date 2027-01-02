# Next.js template

This is a Next.js App Router SaaS starter built on `@omnibase/sdk` and the Omnibase API. It includes authentication, workspace onboarding, projects, member management, billing, email senders and domains, uploads, and account settings.

## Development

`omnibase init` writes the project scaffold in `omnibase/` and copies this template over it. Configure secrets in `omnibase/.env.local`, then run:

```bash
bun install
omnibase start
bun run dev
```

`omnibase start` preflights and starts the local Omnibase control plane, then exits. Run `bun run dev` separately to start the Next.js dev server on `http://localhost:3000`.

## Deploy

```bash
omnibase auth login
omnibase branch new
omnibase sync
omnibase workers deploy
```

The app is built with [OpenNext](https://opennext.js.org/cloudflare) and runs on Cloudflare Workers. `wrangler.jsonc` lists the settings it gets as `{NAME}` placeholders, which `workers deploy` fills in from `omnibase/.env.<branch>`. Keep real values, including secrets, in that gitignored file and only placeholders in `wrangler.jsonc`.

`branch new` saves `OMNIBASE_SERVICE_KEY` for you. `omnibase sync` saves `STRIPE_WEBHOOK_SECRET`, so run it before `omnibase workers deploy`.

## Key files

- `src/lib/server.ts` — session-scoped Omnibase and PostgREST clients for server components and actions, plus key clients for creating and joining workspaces, and for creating and editing roles
- `src/lib/client.ts` — browser SDK configuration
- `src/app/auth/` — auth flow pages using `@omnibase/shadcn` forms and the Omnibase API auth routes
- `src/app/error.tsx` — the "Try again" page people see when a page fails to load, for example while the API is down
- `src/app/(app)/` — authenticated workspace UI using `@omnibase/shadcn` components
- `wrangler.jsonc` and `open-next.config.ts` — Cloudflare Workers build, run by `bun run build:cloudflare`
- `omnibase/` — Prisma schema, RLS policies, permission namespaces, Stripe config, and project config
- `scripts/seed.ts` — seed a demo project for a workspace

## Data access

Projects are stored in Postgres and queried through PostgREST with the signed-in user's session. The Prisma schema, initial migration, and `definePolicy` rules live in `omnibase/db/`. After starting the local stack, run `omnibase --env local sync db permissions`. After changing the schema or a policy, run `omnibase migrate generate`, sync again, then run `omnibase typegen`.

The policies use the permissions in `omnibase/permissions/`:

- `tenants.ts` says what each role can do. Everyone in a workspace can see its projects. Only owners and admins can create, update or delete them.
- `project.ts` lets you share one project with one person. Create a `can_view`, `can_update` or `can_delete` relationship on it.

Creating and joining a workspace use `OMNIBASE_SERVICE_KEY` on the server, in `src/app/onboarding/actions.ts`. Add your own checks there, such as a limit on free workspaces.

Creating and editing roles uses `OMNIBASE_SERVICE_KEY` on the server, because a role can name a single project. Permissions on projects outside the workspace are dropped.

After changing a permission, sync `permissions`. You don't need a new migration.

## Billing

Plans are defined in `omnibase/stripe/subscriptions.config.json` and the webhook endpoint in `omnibase/stripe/webhooks.config.json`; all `omnibase/stripe/*.config.json` files are merged when syncing. The pricing page starts checkout through the Omnibase Stripe proxy; the customer portal link is also proxied.

On a cloud branch, checkout works once the project's Stripe account is set up. Until then, checkout sends people back to `/billing` with a message saying it isn't available yet. Run `omnibase stripe onboard` to get the setup link.
