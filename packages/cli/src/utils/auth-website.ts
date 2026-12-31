import type { DeploymentConfig, OmnibaseConfig } from "./config";

export const AUTH_WEBSITE_URL = "AUTH_WEBSITE_URL";

export const DEFAULT_WORKER_DOMAIN = "omnibase-workers.app";

const LOCAL_WEBSITE_PORT = 3000;

export interface AuthWebsiteOptions {
	envName: string;
	apiUrl?: string;
	workerDomain?: string;
}

function trimUrl(url: string): string {
	return url.trim().replace(/\/+$/, "");
}

export function authDeploymentOf(
	config: OmnibaseConfig,
): DeploymentConfig | undefined {
	const marked = config.deployments.filter((deployment) => deployment.auth);
	if (marked.length > 1) {
		throw new Error(
			`Only one [[deployments]] entry can have auth = true, but ${marked.map((deployment) => deployment.name).join(", ")} all do.`,
		);
	}
	return marked[0];
}

export function deploymentUrl(
	apiUrl: string,
	deploymentName: string,
	workerDomain = DEFAULT_WORKER_DOMAIN,
): string {
	const composedSlug = new URL(apiUrl).hostname.split(".")[0];
	if (!composedSlug) {
		throw new Error(`Could not derive a branch slug from ${apiUrl}`);
	}
	return `https://${composedSlug}-${deploymentName}.${workerDomain.replace(/^\.+/, "")}`;
}

export function resolveAuthWebsiteUrl(
	config: OmnibaseConfig,
	secrets: Record<string, string>,
	options: AuthWebsiteOptions,
): string | undefined {
	const override = trimUrl(secrets[AUTH_WEBSITE_URL] ?? "");
	if (override) return override;

	const deployment = authDeploymentOf(config);
	if (!deployment) return undefined;
	if (options.envName === "local") {
		return `http://127.0.0.1:${deployment.port ?? LOCAL_WEBSITE_PORT}`;
	}
	const apiUrl = options.apiUrl || secrets.OMNIBASE_API_URL;
	if (!apiUrl) return undefined;
	return deploymentUrl(
		apiUrl,
		deployment.name,
		options.workerDomain ?? secrets.OMNIBASE_WORKER_DOMAIN,
	);
}

function missingAuthWebsite(envName: string): Error {
	return new Error(
		`No sign-in website set. Add auth = true to the [[deployments]] entry in omnibase.toml that has your sign-in pages, or set ${AUTH_WEBSITE_URL} in omnibase/.env.${envName}.`,
	);
}

export function assertAuthWebsite(
	config: OmnibaseConfig,
	secrets: Record<string, string>,
	envName: string,
): void {
	if (!secrets[AUTH_WEBSITE_URL]?.trim() && !authDeploymentOf(config)) {
		throw missingAuthWebsite(envName);
	}
}

export function requireAuthWebsiteUrl(
	config: OmnibaseConfig,
	secrets: Record<string, string>,
	options: AuthWebsiteOptions,
): string {
	const url = resolveAuthWebsiteUrl(config, secrets, options);
	if (!url) throw missingAuthWebsite(options.envName);
	return url;
}

export function withAuthWebsiteUrl(
	config: OmnibaseConfig,
	secrets: Record<string, string>,
	options: AuthWebsiteOptions,
): Record<string, string> {
	const needed = JSON.stringify(config).includes(`{${AUTH_WEBSITE_URL}}`);
	const url = needed
		? requireAuthWebsiteUrl(config, secrets, options)
		: resolveAuthWebsiteUrl(config, secrets, options);
	return url ? { ...secrets, [AUTH_WEBSITE_URL]: url } : secrets;
}
