"use server";

import type { CreateRequest } from "@omnibase/sdk";
import { revalidatePath } from "next/cache";
import { keepOwnItems } from "@/lib/role-permissions";
import {
	createAppKeyClient,
	createClient,
	createServerClient,
} from "@/lib/server";

export async function inviteUser(data: CreateRequest): Promise<void> {
	const websiteUrl =
		process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:3000";
	const omnibase = await createClient();
	await omnibase.tenants.invites.createInvite({
		email: data.email,
		role: data.role,
		inviteUrl: `${websiteUrl}/accept-invite`,
	});
	revalidatePath("/members");
}

export async function updateMemberRole(
	userId: string,
	role: string,
): Promise<void> {
	const omnibase = await createClient();
	await omnibase.tenants.members.updateTenantUserRole({ userId, role });
	revalidatePath("/members");
}

export async function removeMember(userId: string): Promise<void> {
	const omnibase = await createClient();
	await omnibase.tenants.members.removeTenantUser({ userId });
	revalidatePath("/members");
}

async function ownPermissions(permissions: string[]): Promise<string[]> {
	const db = await createServerClient();
	const { data: projects, error } = await db.from("projects").select("id");
	if (error) {
		throw new Error("Could not load your projects. Try again.");
	}
	return keepOwnItems(permissions, { project: projects.map((p) => p.id) });
}

export async function createRole(role: {
	role_name: string;
	permissions: string[];
}): Promise<void> {
	const permissions = await ownPermissions(role.permissions);
	const omnibase = await createAppKeyClient();
	await omnibase.tenants.roles.createRole({
		roleName: role.role_name,
		permissions,
	});
	revalidatePath("/members");
}

export async function updateRole(role: {
	role_id: string;
	role_name: string;
	permissions: string[];
}): Promise<void> {
	const permissions = await ownPermissions(role.permissions);
	const omnibase = await createAppKeyClient();
	await omnibase.tenants.roles.updateRole({
		roleId: role.role_id,
		body: { permissions },
	});
	revalidatePath("/members");
}
