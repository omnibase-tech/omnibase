import { AuthApi } from "@omnibase/sdk";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { UnifiedLayoutClient } from "@/components/layout-client";
import { withReturnTo } from "@/lib/return-to";
import { getOmnibaseConfiguration } from "@/lib/server";
import { currentReturnTo, isUnauthorized } from "@/lib/session";
import { SIDEBAR_COOKIE } from "@/lib/sidebar-constant";

export const metadata: Metadata = {
	title: "OmniBase Dashboard",
	description: "Manage your organization and projects",
};

export default async function ProjectLayout({
	children,
}: {
	children: ReactNode;
}) {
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
		return redirect(withReturnTo("/onboarding", await currentReturnTo()));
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
			defaultSidebarCollapsed={defaultSidebarCollapsed}
		>
			{children}
		</UnifiedLayoutClient>
	);
}
