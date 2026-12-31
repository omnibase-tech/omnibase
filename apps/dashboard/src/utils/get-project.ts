import { cache } from "react";
import { cloudBranches } from "@/lib/project-branches";
import { createServerClient } from "@/lib/server";

function withUrls<T extends { host: string | null }>(branch: T) {
	return {
		...branch,
		api_url: branch.host ? `https://${branch.host}` : null,
		postgrest_url: branch.host ? `https://${branch.host}/api/v1/rest` : null,
		database_host: branch.host,
		database_pooler_host: branch.host,
	};
}

export const getProjectBranch = cache(
	async (projectId: string, branchName: string) => {
		const db = await createServerClient();
		const { data, error } = await db
			.from("project_branches")
			.select("*, project:projects!inner(name, tenant_id)")
			.eq("project_id", projectId)
			.eq("name", branchName)
			.single();

		if (error) {
			console.warn(error);
			return null;
		}

		const { project, name, ...branch } = data;
		return {
			...withUrls(branch),
			name: project.name,
			tenant_id: project.tenant_id,
			branch_name: name,
		};
	},
);

export const getProjectBranches = cache(async (projectId: string) => {
	const db = await createServerClient();
	const { data, error } = await db
		.from("project_branches")
		.select("*, project:projects!inner(name, tenant_id)")
		.eq("project_id", projectId)
		.eq("status", "active")
		.eq("type", "deployed")
		.order("name");

	if (error) {
		console.warn(error);
		return null;
	}

	return data.map(({ project, name, ...branch }) => ({
		...withUrls(branch),
		name: project.name,
		tenant_id: project.tenant_id,
		branch_name: name,
	}));
});

export const getAllProjectBranches = cache(async () => {
	const db = await createServerClient();
	const { data, error } = await db
		.from("project_branches")
		.select("*, project:projects!inner(name, tenant_id)")
		.eq("status", "active")
		.eq("type", "deployed")
		.order("created_at", { ascending: false });

	if (error) {
		console.warn(error);
		return null;
	}

	return data.map(({ project, name, ...branch }) => ({
		...withUrls(branch),
		name: project.name,
		tenant_id: project.tenant_id,
		branch_name: name,
	}));
});

export const getProjectWithBranches = cache(async (projectId: string) => {
	const db = await createServerClient();
	const { data, error } = await db
		.from("projects")
		.select(
			"id, name, project_branches(id, name, type, status, stripe_account_id)",
		)
		.eq("id", projectId)
		.maybeSingle();

	if (error) {
		console.warn(error);
		return null;
	}
	if (!data) return null;

	const { project_branches: branches, ...project } = data;
	return { ...project, branches };
});

export const getAllProjects = cache(async () => {
	const db = await createServerClient();
	const { data, error } = await db
		.from("projects")
		.select("id, name, tenant_id, project_branches(name, status, type)")
		.order("name");

	if (error) {
		console.warn(error);
		return null;
	}

	return data.map(({ project_branches: branches, ...project }) => ({
		...project,
		in_cloud: cloudBranches(branches).length > 0,
	}));
});
