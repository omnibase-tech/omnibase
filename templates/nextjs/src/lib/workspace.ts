import type { AuthTenant } from "@omnibase/sdk";
import { createClient } from "@/lib/server";

export async function getActiveWorkspace(): Promise<AuthTenant | null> {
	const omnibase = await createClient();
	const response = await omnibase.auth.listTenants();
	const active = (response.tenants ?? []).find((item) => item.isActive);
	return active?.tenant ?? null;
}
