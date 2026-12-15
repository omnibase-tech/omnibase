---
title: "CLI Reference"
---

# OmniBase CLI

OmniBase CLI - Manage Docker Compose services and environment configuration

## Usage

```
omnibase [command] [options]
```

## Global Options

- **`-V, --version`** — output the version number
- **`--env <environment>`** — Override environment for this command
- **`--mode <mode>`** — Docker compose mode: 'dev', 'test', 'perf-test', or 'default' (default: default)

## Commands

- [`init`](/cli/0.16/init) — Initialize a new omnibase project
- [`start`](/cli/0.16/start) — Start services and deployment dev servers
- [`stop`](/cli/0.16/stop) — Stop the Docker Compose services
- [`permissions`](/cli/0.16/permissions) — Manage Ory Keto permissions
- [`auth`](/cli/0.16/auth) — Manage authentication profiles
- [`stripe`](/cli/0.16/stripe) — Manage Stripe configuration
- [`email`](/cli/0.16/email) — Manage email templates
- [`migrate`](/cli/0.16/migrate) — Database migration management
- [`policy`](/cli/0.16/policy) — Database policy management
- [`typegen`](/cli/0.16/typegen) — Generate types from the database schema
- [`branch`](/cli/0.16/branch) — Manage project branches
- [`config`](/cli/0.16/config) — Manage cloud environment configuration
- [`workers`](/cli/0.16/workers) — Manage Cloudflare Workers deployments
- [`domains`](/cli/0.16/domains) — Manage account-level custom domains
- [`sync`](/cli/0.16/sync) — Sync local configuration to a remote environment
- [`docs`](/cli/0.16/docs) — Search and read the Omnibase documentation
