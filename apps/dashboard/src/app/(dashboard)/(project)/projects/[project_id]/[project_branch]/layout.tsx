import { AuthApi } from "@omnibase/sdk";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UnifiedLayoutClient } from "@/components/layout-client";
import { withReturnTo } from "@/lib/return-to";
import { getOmnibaseConfiguration } from "@/lib/server";
import { currentReturnTo, isUnauthorized } from "@/lib/session";
import { SIDEBAR_COOKIE } from "@/lib/sidebar-constant";
import {
	getAllProjects,
	getProjectBranch,
	getProjectBranches,
} from "@/utils/get-project";

export const metadata: Metadata = {
	title: "Omnibase Dashboard",
	description: "Manage your organization and projects",
};

interface ProjectLayoutProps {
	children: React.ReactNode;
	params: Promise<{ project_id: string; project_branch: string }>;
}

export default async function ProjectLayout({
	children,
	params,
}: ProjectLayoutProps) {
	const { project_id, project_branch } = await params;
	const project = await getProjectBranch(project_id, project_branch);

	if (!project) {
		redirect("/projects");
	}
	if (project.type === "local") {
		redirect(`/projects/${project_id}`);
	}

	const branches = await getProjectBranches(project_id);
	const branchNames = branches?.map((b) => b.branch_name) || ["main"];

	const projects = await getAllProjects();

	const config = await getOmnibaseConfiguration();
	const authApi = new AuthApi(config);
	let response: Awaited<ReturnType<typeof authApi.listTenants>>;
	try {
		response = await authApi.listTenants();
	} catch (error) {
		if (isUnauthorized(error))
			redirect(withReturnTo("/api/auth/logout", await currentReturnTo()));
		throw error;
	}
	const tenantItems = response.tenants ?? [];
	const activeTenantItem = tenantItems.find((t) => t.isActive);
	if (!activeTenantItem) {
		redirect(withReturnTo("/onboarding", await currentReturnTo()));
	}

	const tenants = tenantItems.map((t) => t.tenant);
	const currentTenantId = activeTenantItem.tenant.id;

	const cookieStore = await cookies();
	const defaultSidebarCollapsed: boolean =
		cookieStore.get(SIDEBAR_COOKIE)?.value === "true";

	return (
		<UnifiedLayoutClient
			tenants={tenants}
			currentTenantId={currentTenantId}
			projectData={{
				branchId: project.id,
				projectId: project_id,
				projectBranch: project.branch_name,
				projectName: project.name,
				branches: branchNames,
			}}
			projects={projects || undefined}
			defaultSidebarCollapsed={defaultSidebarCollapsed}
		>
			{children}
		</UnifiedLayoutClient>
	);
}
