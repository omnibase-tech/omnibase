#!/usr/bin/env node

import * as fs from "node:fs";
import * as path from "node:path";
import { select } from "@inquirer/prompts";
import { Command } from "commander";
import packageJson from "../package.json";
import { addAuthCommands } from "./commands/auth";
import { addBranchCommands } from "./commands/branch";
import { addConfigCommands } from "./commands/config";
import { addDocsCommands } from "./commands/docs";
import { addDomainsCommands } from "./commands/domains";
import { addEmailCommands } from "./commands/email";
import { addMigrateCommands } from "./commands/migrate";
import { addPermissionsCommands } from "./commands/permissions";
import { addPolicyCommands } from "./commands/policy";
import { addProjectCommands } from "./commands/project";
import { addStripeCommands } from "./commands/stripe";
import { addSyncCommands } from "./commands/sync";
import { addTypegenCommands } from "./commands/typegen";
import { addWorkersCommands } from "./commands/workers";
import { writeAgentPointers } from "./utils/agent-files";
import {
	loadConfig,
	localStripeModeOf,
	type OmnibaseConfig,
	setLocalStripeMode,
} from "./utils/config";
import { type ConnectedProject, connectProject } from "./utils/connect-project";
import { getActiveProfile } from "./utils/credentials";
import {
	type DockerComposeOptions,
	getComposeFiles,
	isComposeServiceRunning,
	runDockerComposeCommand,
	validateComposeFiles,
} from "./utils/docker";
import { ensureEnvFilesIgnored } from "./utils/env-ignore";
import {
	findOmnibaseRoot,
	loadLocalEnvironment,
	localApiIsReady,
} from "./utils/environment";
import {
	extractApiError,
	handleCommandError,
	isPromptCancelled,
} from "./utils/errors";
import { installTemplate, selectTemplate } from "./utils/init-templates";
import { ensureLocalEnvFile, upsertLocalEnvFile } from "./utils/local-env";
import {
	configureSelfManagedStripe,
	ensureStartStripeMode,
	promptMissingSelfManagedStripeKeys,
	resolveInitStripeMode,
} from "./utils/local-stripe";
import { logger } from "./utils/logger";
import {
	MANAGED_LOCAL_ENV_KEYS,
	prepareManagedLocalStripe,
} from "./utils/managed-local-stripe";
import {
	applyNamespaceFix,
	fetchBaseNamespaceFiles,
	requirementsFromNamespaceFiles,
} from "./utils/permission-namespaces";
import {
	type EffectiveVersions,
	loadPlatformRequirements,
	resolveApiVersion,
} from "./utils/platform-requirements";
import {
	formatStartSummary,
	LOCAL_API_URL,
	waitForApiReady,
} from "./utils/start-summary";
import { fetchLatestVersions, pinVersionsInToml } from "./utils/versions";

export const program = new Command();

program
	.name("omnibase")
	.description(
		"Omnibase CLI - Manage Docker Compose services and environment configuration",
	)
	.version(packageJson.version)
	.option("--env <environment>", "Override environment for this command")
	.option(
		"--mode <mode>",
		"Docker compose mode: 'dev', 'test', 'perf-test', or 'default' (default: default)",
	);

function createTemplateFiles(targetDir: string): void {
	const omnibaseDir = path.join(targetDir, "omnibase");
	const templateDir = path.join(__dirname, "..", "templates");

	if (!fs.existsSync(omnibaseDir)) {
		fs.mkdirSync(omnibaseDir, { recursive: true });
	}

	fs.cpSync(templateDir, omnibaseDir, { recursive: true });

	writeAgentPointers(targetDir);
}

async function pinTemplateVersions(targetDir: string): Promise<string> {
	const tomlPath = path.join(targetDir, "omnibase", "omnibase.toml");
	const versions = await fetchLatestVersions();
	const apiVersion = versions.api ?? "latest";
	if (!versions.api) {
		logger.warn(
			'Could not resolve the latest api version from Docker Hub; pinning [versions] api = "latest"',
		);
	}
	const toml = fs.readFileSync(tomlPath, "utf-8");
	fs.writeFileSync(tomlPath, pinVersionsInToml(toml, { api: apiVersion }));
	return apiVersion;
}

async function connectInitProject(
	targetDir: string,
	interactive: boolean,
): Promise<ConnectedProject | null> {
	try {
		return await connectProject(targetDir, { interactive });
	} catch (error) {
		logger.warn(
			isPromptCancelled(error)
				? "Skipped connecting a project"
				: `Could not connect a project: ${await extractApiError(error)}`,
		);
		return null;
	}
}

async function scaffoldPermissions(
	targetDir: string,
	apiVersion: string,
): Promise<void> {
	const dir = path.join(targetDir, "omnibase", "permissions");
	fs.mkdirSync(dir, { recursive: true });

	try {
		const files = await fetchBaseNamespaceFiles(apiVersion);
		const result = applyNamespaceFix(
			targetDir,
			requirementsFromNamespaceFiles(files),
		);
		if (result.written.length > 0) {
			logger.succeed(
				`Added ${result.written.length} permission namespace file(s)`,
			);
		}
		if (result.fixed.length > 0) {
			logger.succeed(
				`Updated ${result.fixed.length} permission namespace(s) to match the API`,
			);
		}
	} catch {
		logger.warn(
			`Could not fetch base permissions for api ${apiVersion}; run 'omnibase permissions fix' once your project or branch is running`,
		);
	}
}

async function resolvePlatformVersions(
	config: OmnibaseConfig,
): Promise<EffectiveVersions> {
	const requestedApi = config.versions?.api;
	if (!requestedApi) {
		throw new Error(
			"[versions] api is required; pin it in omnibase.toml so auth, permissions, PostgREST and Postgres resolve from the matching API release",
		);
	}

	const apiVersion = await resolveApiVersion(requestedApi);
	const { versions } = await loadPlatformRequirements(apiVersion, {
		...(config.versions ?? {}),
		api: apiVersion,
	});
	return versions;
}

async function runDockerCompose(
	_envOverride?: string,
	composeMode?: string,
	command?: string,
	services: string[] = [],
	stdio: "inherit" | "pipe" | "ignore" = "inherit",
	versions?: Record<string, string>,
	envOptions?: Pick<
		DockerComposeOptions,
		"envOverrides" | "unsetEnv" | "profiles"
	>,
): Promise<void> {
	try {
		const envConfig = loadLocalEnvironment();

		const composeFiles = getComposeFiles(composeMode);
		validateComposeFiles(composeFiles);

		runDockerComposeCommand(command || "up", services, {
			mode: composeMode,
			envConfig,
			stdio,
			versions,
			...envOptions,
		});
	} catch (error) {
		if (error instanceof Error) {
			throw new Error(`Docker compose command failed: ${error.message}`);
		}
		throw error;
	}
}

program
	.command("init")
	.argument("[dir]", "Target directory (defaults to the current directory)")
	.summary("Initialize a new omnibase project")
	.description(
		"Scaffold an `omnibase/` directory with the project template files.\n\n" +
			"Creates `omnibase/omnibase.toml`, `omnibase/.env.local`, a Stripe " +
			"config, the default `omnibase/db/` layout, and `omnibase/permissions/` " +
			"with the base namespaces from the pinned API release's Git tag. If an " +
			"`omnibase/` directory already exists the command exits without changing " +
			"anything.\n\n" +
			"An interactive run asks what to start from: an empty project or a " +
			"published template. Templates are downloaded from `template-<name>.tar.gz` " +
			"release assets on the CLI's GitHub releases. Use `--template <name>` and " +
			"`--yes` for non-interactive runs; without a TTY and without `--template`, " +
			"`init` falls back to an empty project. Use `--ref <ref>` to test an " +
			"unreleased template from a branch or commit.\n\n" +
			'Local Stripe mode is stored as `[local.stripe].mode = "cloud"` or ' +
			'`"self-managed"`. Interactive runs ask which mode to use; ' +
			"`--stripe-self-managed` skips that prompt. Self-managed mode can prompt " +
			"for Stripe test keys and saves them to `omnibase/.env.local` (leave blank " +
			"to skip).\n\n" +
			"If you are logged in (`omnibase auth login`), `init` also creates a " +
			"project, or lets you pick one you already have, and saves its ID as " +
			"`project_id` in `omnibase.toml`. A new project only exists for local " +
			"development until you run `omnibase branch new`.\n\n" +
			"The generated `omnibase.toml` pins `api` to the latest published " +
			"version. Auth, permissions, PostgREST, and Postgres resolve from that " +
			"API release's platform requirements, so new projects don't pick up " +
			"breaking images without an API bump. If Docker Hub can't be reached, " +
			"`api` is pinned to `latest`, and `omnibase start` resolves the newest " +
			"published API release before loading its platform requirements.\n\n" +
			"```bash\n" +
			"omnibase init\n" +
			"omnibase init my-app --template nextjs --yes\n" +
			"omnibase init --template nextjs --ref main\n" +
			"```\n\n" +
			"After: run `omnibase start` to work locally, or `omnibase branch new`, " +
			"`omnibase sync`, and `omnibase workers deploy` to run it in the cloud.",
	)
	.option("--template <name>", "Template to start from")
	.option("--yes", "Accept defaults for non-interactive runs")
	.option(
		"--ref <ref>",
		"Git ref of the template for testing unreleased changes",
	)
	.option(
		"--stripe-self-managed",
		'Use your own Stripe keys for local development ([local.stripe].mode = "self-managed")',
	)
	.action(
		async (
			dir: string | undefined,
			cmdOptions: {
				template?: string;
				yes?: boolean;
				ref?: string;
				stripeSelfManaged?: boolean;
			},
		) => {
			const currentDir = dir ? path.resolve(process.cwd(), dir) : process.cwd();
			const omnibaseDir = path.join(currentDir, "omnibase");

			if (fs.existsSync(omnibaseDir)) {
				logger.warn("omnibase directory already exists");
				logger.log(
					"  Remove the existing omnibase directory if you want to reinitialize",
				);
				return;
			}

			const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
			const selection = await selectTemplate({
				template: cmdOptions.template,
				ref: cmdOptions.ref,
				yes: cmdOptions.yes,
				interactive,
				selectFn: (options) => select(options),
			});
			const stripeMode = await resolveInitStripeMode({
				selfManaged: cmdOptions.stripeSelfManaged,
				yes: cmdOptions.yes,
				interactive,
			});
			const stripeKeyPlan =
				stripeMode === "self-managed" && interactive && !cmdOptions.yes
					? await promptMissingSelfManagedStripeKeys(currentDir, {
							env: process.env,
						})
					: undefined;

			if (dir && !fs.existsSync(currentDir)) {
				fs.mkdirSync(currentDir, { recursive: true });
			}

			logger.start("Initializing omnibase project...");
			if (selection) {
				logger.update(`Downloading ${selection.name} template...`);
				try {
					await installTemplate({
						name: selection.name,
						targetDir: currentDir,
						ref: selection.ref,
					});
				} catch (error) {
					await handleCommandError(error);
				}
			} else {
				createTemplateFiles(currentDir);
			}
			ensureLocalEnvFile(currentDir);
			ensureEnvFilesIgnored(currentDir);
			let stripeKeysSaved = false;
			if (stripeMode) {
				setLocalStripeMode(currentDir, stripeMode);
				if (stripeKeyPlan && Object.keys(stripeKeyPlan.entries).length > 0) {
					stripeKeysSaved =
						upsertLocalEnvFile(currentDir, stripeKeyPlan.entries, {
							env: process.env,
						}).written.length > 0;
				}
			}
			const apiVersion = await pinTemplateVersions(currentDir);
			await scaffoldPermissions(currentDir, apiVersion);
			logger.succeed(
				selection
					? `Project initialized with the ${selection.name} template`
					: "Project initialized successfully",
			);
			if (stripeMode) {
				logger.log(`Local Stripe mode: ${stripeMode}`);
			}
			if (stripeKeysSaved) {
				logger.log("Saved Stripe keys to omnibase/.env.local");
			}
			if (stripeKeyPlan && stripeKeyPlan.missing.length > 0) {
				logger.warn(
					`Stripe keys not configured (${stripeKeyPlan.missing.join(", ")}); add them to omnibase/.env.local or when running 'omnibase start'`,
				);
			}
			const connected = await connectInitProject(
				currentDir,
				interactive && !cmdOptions.yes,
			);
			if (connected) {
				logger.succeed(
					connected.created
						? `Created project ${connected.project.name}`
						: `Connected to project ${connected.project.name}`,
				);
			}
			logger.newline();
			logger.log("To run it locally:");
			logger.log("  omnibase start");
			logger.newline();
			logger.log("To run it in the cloud:");
			if (!getActiveProfile()) logger.log("  omnibase auth login");
			logger.log("  omnibase branch new");
			logger.log("  omnibase sync");
			if (fs.existsSync(path.join(currentDir, "package.json"))) {
				logger.log("  bun install");
			}
			logger.log("  omnibase workers deploy");
		},
	);

program
	.command("start")
	.summary("Start local control-plane services")
	.description(
		"Pulls the control-plane images with `docker compose pull`, starts the " +
			"local control-plane services in the background with `docker compose up -d`, " +
			"and waits for the API's `/health/ready` endpoint (2 minute timeout). " +
			"Once ready, prints a summary of the service URLs. Stop services with " +
			"`omnibase stop`.\n\n" +
			"If a `{VAR}` in omnibase.toml has no value, nothing is started and the " +
			"missing values are listed.\n\n" +
			"Deployments configured under `[[deployments]]` are not started by this " +
			"command.\n\n" +
			"Image versions: `api` is pinned under `[versions]` in omnibase.toml. " +
			"Auth, permissions, PostgREST, and Postgres resolve from the pinned API " +
			"release's platform requirements; override them under `[versions]` only " +
			"when needed.\n\n" +
			"```bash\n" +
			"omnibase start\n" +
			"omnibase start --build\n" +
			"```",
	)
	.option("--build", "Build images before starting containers")
	.option("-d, --detach", "Run containers in the background (default)")
	.option("--verbose", "Show docker compose up output")
	.action(async (cmdOptions) => {
		try {
			const globalOptions = program.opts();
			const mode = globalOptions.mode || "local";
			const upCommand = ["up", "-d", cmdOptions.build ? "--build" : ""]
				.filter(Boolean)
				.join(" ");

			const root = findOmnibaseRoot();
			const config = loadConfig(root);
			const localEnv = loadLocalEnvironment(root);
			const localApiUrl = localEnv.omnibaseApiUrl || LOCAL_API_URL;
			if (
				(await localApiIsReady(localApiUrl)) &&
				!isComposeServiceRunning("rest-api")
			) {
				throw new Error(
					`Another Omnibase instance is already running at ${localApiUrl}. Stop it before starting this project.`,
				);
			}
			const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
			const stripeMode = await ensureStartStripeMode(root, { interactive });
			let composeEnv: Pick<
				DockerComposeOptions,
				"envOverrides" | "unsetEnv" | "profiles"
			> = {
				envOverrides: { STRIPE_MANAGED: "false" },
				unsetEnv: [...MANAGED_LOCAL_ENV_KEYS],
			};
			if (stripeMode === "self-managed") {
				const stripe = await configureSelfManagedStripe(root, {
					interactive,
					env: process.env,
				});
				if (stripe.saved.length > 0) {
					logger.info("Saved Stripe keys to omnibase/.env.local");
				}
				if (stripe.missing.length > 0) {
					logger.warn(
						`Stripe keys not configured (${stripe.missing.join(", ")}); Stripe features will be unavailable`,
					);
				}
			} else if (stripeMode === "cloud") {
				const managed = await prepareManagedLocalStripe(root, {
					interactive,
				});
				composeEnv = {
					envOverrides: managed.envOverrides,
					unsetEnv: [...MANAGED_LOCAL_ENV_KEYS],
					profiles: ["managed-stripe"],
				};
				logger.log(
					`Local Stripe: cloud (project ${managed.project.name}, branch ${managed.branch.branchName ?? managed.branch.branchId})`,
				);
				if (managed.webhookSecretCreated) {
					logger.log(
						"Generated STRIPE_WEBHOOK_SECRET in omnibase/.env.local; restart your app dev server if it is already running",
					);
				}
			} else {
				logger.warn(
					"No [local.stripe].mode configured; skipping local Stripe setup",
				);
			}
			const versions = await resolvePlatformVersions(config);

			logger.log(
				`Versions: api ${versions.api}, auth ${versions.auth}, perm ${versions.perm}, postgrest ${versions.postgrest}, postgres ${versions.postgres}`,
			);
			logger.log("Pulling images...");
			await runDockerCompose(
				globalOptions.env || "local",
				mode,
				"pull",
				[],
				"inherit",
				versions,
				composeEnv,
			);
			logger.start("Starting services...");
			await runDockerCompose(
				globalOptions.env || "local",
				mode,
				upCommand,
				[],
				cmdOptions.verbose ? "inherit" : "pipe",
				versions,
				composeEnv,
			);

			logger.update("Waiting for services to be ready...");
			const ready = await waitForApiReady();
			if (!ready) {
				logger.fail(
					"API did not report ready within 2 minutes; services may still be starting",
				);
				process.exit(1);
			}

			logger.succeed("Omnibase is running");
			formatStartSummary([]).forEach((line) => {
				logger.log(line);
			});
			logger.newline();
		} catch (error) {
			logger.fail(error instanceof Error ? error.message : String(error));
			process.exit(1);
		}
	});

program
	.command("stop")
	.summary("Stop the Docker Compose services")
	.description(
		"Stop the local control-plane services started by `omnibase start`.\n\n" +
			"Runs `docker compose down` for the current compose mode.\n\n" +
			"```bash\n" +
			"omnibase stop\n" +
			"```",
	)
	.action(async () => {
		try {
			const options = program.opts();
			const root = findOmnibaseRoot();
			const profiles =
				localStripeModeOf(loadConfig(root)) === "cloud"
					? ["managed-stripe"]
					: [];
			logger.start("Stopping services...");
			await runDockerCompose(
				"local",
				options.mode,
				"down",
				[],
				"inherit",
				{},
				{ profiles },
			);
			logger.succeed("Services stopped");
		} catch (error) {
			logger.fail(error instanceof Error ? error.message : String(error));
			process.exit(1);
		}
	});

addPermissionsCommands(program);
addAuthCommands(program);
addStripeCommands(program);
addEmailCommands(program);
addMigrateCommands(program);
addPolicyCommands(program);
addTypegenCommands(program);
addProjectCommands(program);
addBranchCommands(program);
addConfigCommands(program);
addWorkersCommands(program);
addDomainsCommands(program);
addSyncCommands(program);
addDocsCommands(program);

if (require.main === module) {
	program.parse();
}
