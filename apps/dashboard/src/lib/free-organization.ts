import type { PostgrestClient } from "@supabase/postgrest-js";
import { FREE_PLAN_ID } from "@/lib/billing";

export type Organization = { id: string; name: string };

type OrganizationRow = { tenant_id: string; tenants: { name: string } | null };

const ORGANIZATION_COLUMNS = "tenant_id, tenants(name)";

function toOrganization(row: OrganizationRow): Organization {
	return { id: row.tenant_id, name: row.tenants?.name ?? "" };
}

async function onFreePlan(
	db: PostgrestClient,
	organizations: Organization[],
): Promise<Organization[]> {
	if (organizations.length === 0) return [];
	const { data, error } = await db
		.from("tenant_billing")
		.select("tenant_id, plan_id")
		.in(
			"tenant_id",
			organizations.map(({ id }) => id),
		)
		.neq("plan_id", FREE_PLAN_ID)
		.overrideTypes<{ tenant_id: string }[], { merge: false }>();
	if (error) throw new Error(`Failed to load plans: ${error.message}`);
	const paid = new Set(data.map((row) => row.tenant_id));
	return organizations.filter(({ id }) => !paid.has(id));
}

export async function findFreeOrganization(
	db: PostgrestClient,
	userId: string,
): Promise<Organization | undefined> {
	const { data, error } = await db
		.schema("auth")
		.from("tenant_users")
		.select(ORGANIZATION_COLUMNS)
		.eq("user_id", userId)
		.order("joined_at")
		.overrideTypes<OrganizationRow[], { merge: false }>();
	if (error) throw new Error(`Failed to load organizations: ${error.message}`);
	return (await onFreePlan(db, data.map(toOrganization)))[0];
}

export async function isInviteToFreeOrganization(
	db: PostgrestClient,
	token: string,
): Promise<boolean> {
	const { data, error } = await db
		.schema("auth")
		.from("tenant_invites")
		.select(ORGANIZATION_COLUMNS)
		.eq("token", token)
		.overrideTypes<OrganizationRow[], { merge: false }>();
	if (error) throw new Error(`Failed to load the invite: ${error.message}`);
	return (await onFreePlan(db, data.map(toOrganization))).length > 0;
}
