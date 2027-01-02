"use server";

import { ResponseError } from "@omnibase/sdk";
import { revalidatePath } from "next/cache";
import { createClient, createServiceClient } from "@/lib/server";

const LAST_OWNER =
	"You're the only owner. Make someone else an owner first, or delete the organization.";
const LEAVE_FAILED = "Couldn't leave the organization. Try again in a minute.";

export async function leaveOrganization(): Promise<{ error?: string }> {
	const { identity, tenant } = await (await createClient()).auth.getSession();
	if (!identity || !tenant) return { error: LEAVE_FAILED };

	try {
		await createServiceClient(
			identity.id,
			tenant.id,
		).tenants.members.removeTenantUser({ userId: identity.id });
	} catch (error) {
		if (error instanceof ResponseError && error.response.status === 400) {
			return { error: LAST_OWNER };
		}
		console.error("Failed to leave the organization:", error);
		return { error: LEAVE_FAILED };
	}
	revalidatePath("/", "layout");
	return {};
}
