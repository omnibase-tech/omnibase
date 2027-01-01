import { checkbox } from "@inquirer/prompts";
import type { Command } from "commander";
import { DatabaseMigrationService } from "../services/db/migrate";
import { getCommandContextWithEnv } from "../utils/context";
import {
	type EnvironmentConfig,
	findOmnibaseRoot,
	selectEnvironment,
} from "../utils/environment";
import { logger } from "../utils/logger";
import { pushEnvConfig, resolveCloudConfig } from "./config";
import { pushEmailTemplates } from "./email";
import { pushPermissions } from "./permissions";
import { assertStripeConfigFilled, pushStripeConfig } from "./stripe";

interface SyncService {
	name: string;
	label: string;
	description: string;
	push: (envOverride?: string, mode?: string) => Promise<void>;
	cloudOnly?: boolean;
	check?: (env: EnvironmentConfig) => void;
}

const SERVICES: SyncService[] = [
	{
		name: "permissions",
		label: "Permissions",
		description: "Ory Keto namespace files",
		push: pushPermissions,
	},
	{
		name: "db",
		label: "Database",
		description: "SQL migration files",
		push: async (env) =>
			new DatabaseMigrationService().push(
				"omnibase/db/migrations",
				await selectEnvironment(env),
			),
	},
	{
		name: "email",
		label: "Email",
		description: "HTML email templates",
		push: pushEmailTemplates,
	},
	{
		name: "stripe",
		label: "Stripe",
		description: "Stripe product/price configuration",
		push: pushStripeConfig,
		check: (env) => assertStripeConfigFilled(env.name),
	},
	{
		name: "config",
		label: "Config",
		description: "Environment configuration (cloud only)",
		push: pushEnvConfig,
		check: (env) => {
			resolveCloudConfig(findOmnibaseRoot(), env);
		},
		cloudOnly: true,
	},
];

function checkServices(services: string[], env: EnvironmentConfig): void {
	const problems: string[] = [];
	for (const service of SERVICES) {
		if (!service.check || !services.includes(service.name)) continue;
		try {
			service.check(env);
		} catch (error) {
			problems.push(error instanceof Error ? error.message : String(error));
		}
	}
	if (problems.length > 0) {
		throw new Error(`${problems.join("\n")}\nNothing was synced.`);
	}
}

async function runSync(
	services: string[],
	envOverride?: string,
	mode?: string,
): Promise<void> {
	const results: { service: string; success: boolean; error?: string }[] = [];

	for (const serviceName of services) {
		const service = SERVICES.find((s) => s.name === serviceName);
		if (!service) {
			logger.warn(`Unknown service: ${serviceName}`);
			continue;
		}

		logger.newline();
		logger.info(`Syncing ${service.label}...`);

		try {
			await service.push(envOverride, mode);
			results.push({ service: service.name, success: true });
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : String(error);
			results.push({
				service: service.name,
				success: false,
				error: errorMessage,
			});
			logger.fail(`${service.label} sync failed: ${errorMessage}`);
		}
	}

	// Summary
	logger.newline();
	logger.log("Sync Summary:");
	const successful = results.filter((r) => r.success);
	const failed = results.filter((r) => !r.success);

	if (successful.length > 0) {
		logger.succeed(`${successful.length} service(s) synced successfully`);
		for (const result of successful) {
			logger.log(`   - ${result.service}`);
		}
	}

	if (failed.length > 0) {
		logger.fail(`${failed.length} service(s) failed`);
		for (const result of failed) {
			logger.log(`   - ${result.service}: ${result.error}`);
		}
		process.exit(1);
	}
}

export function addSyncCommands(program: Command): void {
	program
		.command("sync [services...]")
		.summary("Sync local configuration to a remote environment")
		.description(
			"Push local project configuration to the selected environment.\n\n" +
				"Available services: `permissions` (Ory Keto namespaces " +
				"and the permit rules for database policies), `db` (SQL " +
				"migration files), `email` (HTML templates), `stripe` (product/price " +
				"config), and `config` (environment config, cloud only).\n\n" +
				"With no arguments, in a terminal, a multi-select shows the available " +
				"services (all pre-checked). Pass service names directly, or `all` to " +
				"sync every service available for the environment. Scripts and CI have " +
				"to pass the services and `--env`. Cloud-only services " +
				"are filtered out for the local environment.\n\n" +
				"Every `{VAR}` in the selected config is checked first. If one has no " +
				"value, nothing is synced.\n\n" +
				"After: a per-service summary reports what synced and what failed.\n\n" +
				"```bash\n" +
				"omnibase sync\n" +
				"omnibase sync all\n" +
				"omnibase sync permissions db\n" +
				"omnibase sync permissions --env dev\n" +
				"```",
		)
		.action(async (services: string[]) => {
			try {
				const ctx = await getCommandContextWithEnv(program);
				logger.info(`Using environment: ${ctx.env.name}`);

				const isLocal = ctx.env.name === "local";

				// Filter services based on environment
				const availableServices = SERVICES.filter(
					(s) => !s.cloudOnly || !isLocal,
				);

				let selectedServices: string[];

				if (services.length === 0) {
					if (!process.stdin.isTTY || !process.stdout.isTTY) {
						throw new Error(
							"Pass the services to sync, like `omnibase sync all`.",
						);
					}
					// Interactive mode
					const choices = availableServices.map((s) => ({
						name: `${s.label} - ${s.description}`,
						value: s.name,
						checked: true,
					}));

					selectedServices = await checkbox({
						message: "Select services to sync:",
						choices,
					});

					if (selectedServices.length === 0) {
						logger.warn("No services selected");
						return;
					}
				} else if (services.includes("all")) {
					// All services (filtered by environment)
					selectedServices = availableServices.map((s) => s.name);
				} else {
					// Specific services
					selectedServices = services;

					// Validate service names
					const validNames = availableServices.map((s) => s.name);
					const invalid = selectedServices.filter(
						(s) => !validNames.includes(s),
					);
					if (invalid.length > 0) {
						// Check if they're trying to use cloud-only services locally
						const cloudOnlyAttempts = invalid.filter((s) =>
							SERVICES.find((svc) => svc.name === s && svc.cloudOnly),
						);
						if (cloudOnlyAttempts.length > 0 && isLocal) {
							logger.fail(
								`Service(s) not available for local environment: ${cloudOnlyAttempts.join(", ")}`,
							);
							logger.log("Use --env flag to specify a cloud environment");
						} else {
							logger.fail(`Unknown service(s): ${invalid.join(", ")}`);
							logger.log(`Available: ${validNames.join(", ")}`);
						}
						process.exit(1);
					}
				}

				checkServices(selectedServices, ctx.env);
				await runSync(selectedServices, ctx.env.name, ctx.mode);
			} catch (error) {
				if (
					error instanceof Error &&
					error.message.includes("User force closed")
				) {
					logger.warn("Sync cancelled");
					process.exit(1);
				}
				logger.fail(error instanceof Error ? error.message : String(error));
				process.exit(1);
			}
		});
}
