"use server";

import { redirect } from "next/navigation";
import { sendWelcomeEmail } from "@/lib/email";
import { createClient } from "@/lib/server";
import { protectedRoute } from "@/lib/session";

export async function createWorkspace(formData: FormData): Promise<never> {
	const name = formData.get("organizationName")?.toString().trim();
	const billingEmail = formData.get("billingEmail")?.toString().trim();
	if (!name || !billingEmail) redirect("/onboarding");

	const session = await protectedRoute("/auth/login");
	const omnibase = await createClient();
	const created = await omnibase.tenants.createTenant({
		name,
		billingEmail,
		type: "organization",
	});
	const identityName = [
		session.identity?.traits?.name?.first,
		session.identity?.traits?.name?.last,
	]
		.filter(Boolean)
		.join(" ");

	await sendWelcomeEmail({
		to: billingEmail,
		name: identityName || billingEmail,
		workspaceName: name,
		tenantId: created.tenant.id,
	}).catch(() => {
		// Welcome email delivery should not block workspace creation.
	});
	redirect("/projects");
}

export async function joinWorkspace(formData: FormData): Promise<never> {
	const token = formData.get("token")?.toString().trim();
	if (!token) redirect("/onboarding");

	const omnibase = await createClient();
	await omnibase.tenants.invites.acceptInvite({ token });
	redirect("/projects");
}
