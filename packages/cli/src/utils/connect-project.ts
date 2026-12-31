import { loadConfig } from "./config";
import { getActiveProfile, type Profile } from "./credentials";
import {
	createManagedHostingClientForProfile,
	type ManagedHostingClient,
	type ManagedProject,
	type ManagedProjectPrompts,
	resolveManagedProject,
} from "./managed-local-stripe";

export interface ConnectProjectOptions {
	interactive: boolean;
	profile?: Profile | null;
	client?: ManagedHostingClient;
	prompts?: Partial<ManagedProjectPrompts>;
}

export interface ConnectedProject {
	project: ManagedProject;
	created: boolean;
}

export async function connectProject(
	projectRoot: string,
	options: ConnectProjectOptions,
): Promise<ConnectedProject | null> {
	const projectId = loadConfig(projectRoot).project_id;
	if (projectId) {
		return { project: { id: projectId, name: projectId }, created: false };
	}

	const profile =
		options.profile === undefined ? getActiveProfile() : options.profile;
	if (!profile?.api_key || !profile.managed_hosting_url) return null;

	return resolveManagedProject(
		projectRoot,
		options.client ?? createManagedHostingClientForProfile(profile),
		{ interactive: options.interactive, prompts: options.prompts },
	);
}
