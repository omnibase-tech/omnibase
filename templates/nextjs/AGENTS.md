# Next.js template

This project is a Next.js App Router SaaS starter on Omnibase.

## Project layout

- `src/app/` — App Router pages. Marketing pages are public; `(app)` requires a session and active workspace.
- `src/app/auth/` — auth flow pages that call the Omnibase auth API routes.
- `src/lib/` — server/client SDK helpers, session helpers, and return-to handling.
- `src/components/ui/` — local UI primitives for app-specific screens not covered by `@omnibase/shadcn`.
- `omnibase/` — Omnibase project config (`omnibase.toml`), Prisma schema, RLS policies, permissions, Stripe config, and env examples.

## Commands

```bash
bun install
bun run dev
bun run typecheck
bun run build
omnibase start
omnibase --env <branch> sync all
omnibase --env <branch> workers deploy
```

Run `omnibase start` for the local control plane, then `bun run dev` for the Next.js app.

Always pass `--env` and the services to sync. Without them the CLI asks, which only works in a terminal. Use `--env local` for the local stack.

`omnibase workers deploy` runs `bun run build:cloudflare` (OpenNext) and deploys the app to the branch. `wrangler.jsonc` lists settings as `{NAME}` placeholders, filled in from `omnibase/.env.<branch>` on deploy. If one has no value, the deploy stops and lists it. Run `omnibase sync all` first, because it saves `STRIPE_WEBHOOK_SECRET` there. Put secrets in that file, never in `wrangler.jsonc`.

## Conventions

- Use `@omnibase/sdk` and the API auth flow routes directly.
- Use `@omnibase/shadcn` components wherever possible (`LoginForm`, `RegistrationForm`, `TenantCreator`, `SwitchActiveTenant`, `UserInvite`, `UserViewer`, `RoleCreator`, `EmailSenders`, `EmailDomains`, `PricingTable`, `SettingsForm`, etc.).
- Query tenant data through PostgREST with the user session; never use the service key in browser code.
- Create and edit roles on the server with `createAppKeyClient()`, and keep only permissions on items the workspace owns (`keepOwnItems()`).
- Generate database types with `omnibase typegen` and maintain policy files with `omnibase policy typegen` / `omnibase policy new` after changing `omnibase/db/`.
- Put access rules in `omnibase/permissions/` and check them in policies with `can()`. `@role` only works in `tenants.ts`. Sync `permissions` after every change, and keep names in step with the policies, because `omnibase migrate generate` stops when `can()` names a permission that doesn't exist.
- Prefix storage object paths with the workspace (tenant) ID.
- Query Omnibase docs with `omnibase docs search "<query>"` instead of guessing API shapes.
