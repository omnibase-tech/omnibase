import * as fs from "node:fs";
import path from "node:path";
import { DatabaseApi } from "@omnibase/sdk";
import { createConfig } from "../../lib/omnibase";
import {
	type EnvironmentConfig,
	findOmnibaseRoot,
	waitForLocalApiReady,
	waitForLocalPostgrestReady,
} from "../../utils/environment";
import { logger } from "../../utils/logger";
import { userInput } from "../../utils/user-input";
import { ensureMigrationDir, zipMigrationsDir } from "./utils";

type GenerateDatabaseTypesLanguageEnum = "typescript" | "go" | "swift";

import {
	composeExec,
	type DockerComposeOptions,
	runDockerComposeCommand,
} from "../../utils/docker";
import { generate } from "./generate/generate";

export type AppliedRevision = {
	version: string;
	description: string;
	type: string;
	applied: number;
	total: number;
	executedAt?: Date;
	error?: string;
};

export type PendingRevision = {
	version: string;
	description: string;
};

export type MigrationStatus = {
	status: string;
	current?: string;
	next?: string;
	baseline?: string;
	applied: AppliedRevision[];
	pending: PendingRevision[];
	outOfOrder?: PendingRevision[];
	error?: string;
};

export const ROLLBACK_ALL = "__none__";

export function rollbackVersions(applied: AppliedRevision[]): string[] {
	return applied
		.filter((revision) => revision.type !== "baseline")
		.map((revision) => revision.version);
}

export function rollbackSteps(versions: string[], selected: string): number {
	if (selected === ROLLBACK_ALL) return versions.length;
	const idx = versions.indexOf(selected);
	if (idx < 0) return 0;
	return versions.length - 1 - idx;
}

export interface RollbackOptions {
	steps?: string;
	name?: string;
}

export function requestedRollbackSteps(
	versions: string[],
	options: RollbackOptions,
): number | null {
	if (options.steps !== undefined) {
		const steps = Number(options.steps);
		if (!Number.isInteger(steps) || steps < 1 || steps > versions.length) {
			throw new Error(
				`--steps must be a whole number from 1 to ${versions.length}, the number of applied migrations.`,
			);
		}
		return steps;
	}
	if (options.name !== undefined) {
		const version = options.name.split("_")[0];
		if (!versions.includes(version)) {
			throw new Error(`Migration '${options.name}' isn't applied.`);
		}
		const steps = rollbackSteps(versions, version);
		if (steps === 0) {
			throw new Error(`'${options.name}' is already the latest migration.`);
		}
		return steps;
	}
	return null;
}

export class DatabaseMigrationService {
	private verifyEnv(
		env: EnvironmentConfig,
	): Required<
		Pick<EnvironmentConfig, "omnibaseApiUrl" | "omnibaseServiceKey">
	> {
		if (!env.omnibaseApiUrl || !env.omnibaseServiceKey)
			throw new Error(
				"Both OMNIBASE_API_URL and OMNIBASE_SERVICE_KEY must be set",
			);
		return {
			omnibaseApiUrl: env.omnibaseApiUrl,
			omnibaseServiceKey: env.omnibaseServiceKey,
		};
	}

	async new(migrationsDir: string, name?: string): Promise<void> {
		ensureMigrationDir(migrationsDir);

		if (!name) name = await userInput("Enter migration name: ");

		const cleanName = name
			.trim()
			.toLowerCase()
			.replace(/[^a-z0-9_\s-]/g, "")
			.replace(/[\s-]+/g, "_");

		const timestamp = Math.floor(Date.now() / 1000);
		const dirName = `${timestamp}_${cleanName}`;
		const dir = path.join(migrationsDir, dirName);

		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(
			path.join(dir, "migration.sql"),
			`-- Migration: ${name}\n`,
		);
		fs.writeFileSync(path.join(dir, "down.sql"), "");

		logger.succeed(`Created migration: ${dirName}`);
		logger.log(`  ${path.join(dir, "migration.sql")}`);
		logger.log(`  ${path.join(dir, "down.sql")}`);
	}

	async push(migrationsDir: string, env: EnvironmentConfig): Promise<void> {
		const vEnv = this.verifyEnv(env);
		ensureMigrationDir(migrationsDir);

		const zip = zipMigrationsDir(migrationsDir).toBuffer();
		const migrationsFile = new File([zip], "migrations.zip", {
			type: "application/zip",
		});
		const config = createConfig({
			apiKey: vEnv.omnibaseServiceKey,
			basePath: vEnv.omnibaseApiUrl,
		});

		const client = new DatabaseApi(config);
		try {
			const response = (await client.uploadDatabaseMigrations({
				migrations: migrationsFile,
			})) as { message?: string };
			logger.succeed(response.message || "Migrations applied successfully");
			await this.restartLocalPostgrest(env);
		} catch (error: unknown) {
			logger.fail("Failed to apply migrations");
			const response = (
				error as {
					response?: { status?: number; text?: () => Promise<string> };
				}
			)?.response;
			if (response?.text) {
				const text = await response.text().catch(() => "");
				console.log("[db-debug] response", {
					status: response.status,
					body: text,
				});
			}
			throw error;
		}
	}

	private async restartLocalPostgrest(env: EnvironmentConfig): Promise<void> {
		if (env.name !== "local") return;
		const dockerOpts: DockerComposeOptions = { envConfig: env, stdio: "pipe" };
		try {
			logger.start("Restarting PostgREST...");
			runDockerComposeCommand("restart", ["postgrest"], dockerOpts);
			if (!(await waitForLocalPostgrestReady())) {
				logger.warn(
					"PostgREST did not become ready after restart; REST requests may fail until it recovers",
				);
				return;
			}
			logger.succeed("PostgREST restarted");
		} catch (error) {
			logger.warn(
				`PostgREST restart failed: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	async status(
		migrationsDir: string,
		env: EnvironmentConfig,
	): Promise<MigrationStatus> {
		const vEnv = this.verifyEnv(env);
		ensureMigrationDir(migrationsDir);

		const zip = zipMigrationsDir(migrationsDir).toBuffer();
		const migrationsFile = new File([zip], "migrations.zip", {
			type: "application/zip",
		});
		const config = createConfig({
			apiKey: vEnv.omnibaseServiceKey,
			basePath: vEnv.omnibaseApiUrl,
		});
		const client = new DatabaseApi(config);
		const response = (await client.getDatabaseMigrationStatus({
			migrations: migrationsFile,
		})) as MigrationStatus;
		return response;
	}

	async reset(migrationsDir: string, env: EnvironmentConfig): Promise<void> {
		this.verifyEnv(env);
		const dockerOpts: DockerComposeOptions = { envConfig: env, stdio: "pipe" };
		logger.start("Ensuring postgres is running...");
		runDockerComposeCommand("up -d", ["postgres"], dockerOpts);
		logger.succeed("Postgres running");

		logger.start("Dropping and recreating database...");
		composeExec(
			"postgres",
			[
				"psql",
				"-U",
				"postgres",
				"-c",
				"DROP DATABASE IF EXISTS db WITH (FORCE)",
				"-c",
				"CREATE DATABASE db",
			],
			dockerOpts,
		);
		logger.succeed("Successfully recreated database");

		logger.start("Applying init migrations...");
		runDockerComposeCommand("restart", ["db-migrate"], dockerOpts);
		logger.succeed("Successfully applied init migrations");

		logger.start("Ensuring rest-api is running...");
		runDockerComposeCommand("restart", ["rest-api"], dockerOpts);
		logger.succeed("Rest API running");

		logger.start("Applying permissions migrations...");
		runDockerComposeCommand("restart", ["permissions-migrate"], dockerOpts);
		runDockerComposeCommand("restart", ["permissions"], dockerOpts);
		logger.succeed("Permissions migrations applied");

		logger.start("Applying auth migrations...");
		runDockerComposeCommand("restart", ["auth-migrate"], dockerOpts);
		runDockerComposeCommand("restart", ["auth"], dockerOpts);
		logger.succeed("Auth migrations applied");

		runDockerComposeCommand("restart", ["postgrest"], dockerOpts);
		if (!(await waitForLocalApiReady(env.omnibaseApiUrl, 30_000))) {
			throw new Error(
				"Local API did not become ready after reset; run `omnibase start` and try again",
			);
		}

		logger.start("Applying user migrations...");
		await this.push(migrationsDir, env);
		logger.succeed("Finished reset");
	}

	async generate(
		migrationsDir: string,
		name: string,
		schemaDir: string,
		policiesDir: string,
		dbUrl: string | undefined,
		apiUrl: string,
		serviceKey?: string,
	) {
		ensureMigrationDir(migrationsDir);
		const files = await generate({
			migrationsDir,
			schemaDir,
			policiesDir,
			dbUrl,
			apiUrl,
			serviceKey,
			migrationName: name,
		});
		logger.succeed(`Generated ${files.length} file(s):`);
		for (const f of files) logger.log(`  ${f}`);
	}

	async down(
		migrationsDir: string,
		env: EnvironmentConfig,
		options: RollbackOptions = {},
	) {
		const vEnv = this.verifyEnv(env);
		ensureMigrationDir(migrationsDir);

		const config = createConfig({
			apiKey: vEnv.omnibaseServiceKey,
			basePath: vEnv.omnibaseApiUrl,
		});
		const client = new DatabaseApi(config);

		const zip = zipMigrationsDir(migrationsDir);
		const zipBuffer = zip.toBuffer();
		const migrationsFile = new File([zipBuffer], "migrations.zip", {
			type: "application/zip",
		});

		let status: MigrationStatus;
		try {
			status = (await client.getDatabaseMigrationStatus({
				migrations: migrationsFile,
			})) as MigrationStatus;
		} catch {
			logger.warn("Could not fetch migration status from API");
			return;
		}

		const versions = rollbackVersions(status.applied);
		if (versions.length < 1) {
			logger.info("No migrations available to rollback");
			return;
		}

		const steps =
			requestedRollbackSteps(versions, options) ??
			(await this.chooseRollback(versions));
		if (!steps) return;

		try {
			logger.start(`Rolling back ${steps} migration(s)...`);
			const res = await client.rollbackDatabaseMigrations({
				migrations: migrationsFile,
				steps: String(steps),
			});
			if (!res) throw new Error();
			logger.succeed(res.message || `Rolled back ${steps} migration(s)`);
			await this.restartLocalPostgrest(env);
		} catch (_error) {
			logger.fail("Failed to rollback migrations");
		}
	}

	private async chooseRollback(versions: string[]): Promise<number> {
		const { select } = await import("@inquirer/prompts");
		const selected = await select({
			message: `Select migration to rollback to (currently at ${versions[versions.length - 1]}):`,
			choices: [
				...versions
					.slice(0, -1)
					.reverse()
					.map((version) => ({ name: version, value: version })),
				{ name: "Cancel", value: "" },
				{
					name: "Roll back every migration (deletes your tables)",
					value: ROLLBACK_ALL,
				},
			],
		});
		return selected ? rollbackSteps(versions, selected) : 0;
	}

	async typegen(
		env: EnvironmentConfig,
		language: GenerateDatabaseTypesLanguageEnum,
		schemas: string,
		outputPath: string,
	) {
		const vEnv = this.verifyEnv(env);
		const config = createConfig({
			apiKey: vEnv.omnibaseServiceKey,
			basePath: vEnv.omnibaseApiUrl,
		});
		const client = new DatabaseApi(config);

		try {
			const data = await client.generateDatabaseTypes({ language, schemas });

			if (!data) {
				throw new Error("No type definitions returned from API");
			}

			const fullOutputPath = path.join(findOmnibaseRoot(), outputPath);
			const outputDir = path.dirname(fullOutputPath);

			if (!fs.existsSync(outputDir)) {
				fs.mkdirSync(outputDir, { recursive: true });
				logger.info(`Created types directory: ${outputDir}`);
			}

			fs.writeFileSync(fullOutputPath, data);

			logger.succeed(`Generated ${language} types`);
			logger.log(`   Location: ${fullOutputPath}`);
		} catch (error) {
			const errorMsg = error instanceof Error ? error.message : "Unknown error";
			throw new Error(
				`Failed to generate types: ${errorMsg}\n` +
					"Please ensure the API is running and accessible.",
			);
		}
	}
}
