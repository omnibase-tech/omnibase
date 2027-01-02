"use server";

import { redirect } from "next/navigation";
import { sendWelcomeEmail } from "@/lib/email";
import { withReturnTo } from "@/lib/return-to";
import { createServiceClient } from "@/lib/server";
import { protectedRoute } from "@/lib/session";

export async function createWorkspace(
	returnTo: string | undefined,
	formData: FormData,
): Promise<never> {
	const name = formData.get("organizationName")?.toString().trim();
	const billingEmail = formData.get("billingEmail")?.toString().trim();
	if (!name || !billingEmail) redirect(withReturnTo("/onboarding", returnTo));

	const session = await protectedRoute("/auth/login", returnTo);
	const omnibase = createServiceClient(session.identity.id);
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
	redirect(returnTo ?? "/projects");
}

export async function joinWorkspace(
	returnTo: string | undefined,
	formData: FormData,
): Promise<never> {
	const token = formData.get("token")?.toString().trim();
	if (!token) redirect(withReturnTo("/onboarding", returnTo));

	const { identity } = await protectedRoute("/auth/login", returnTo);
	const omnibase = createServiceClient(identity.id);
	await omnibase.tenants.invites.acceptInvite({ token });
	redirect(returnTo ?? "/projects");
}

export async function createPersonalWorkspace(
	returnTo: string | undefined,
	formData?: FormData,
): Promise<never> {
	const session = await protectedRoute("/auth/login", returnTo);
	const submittedEmail = formData?.get("email")?.toString().trim();
	const email =
		submittedEmail || session.identity?.traits?.email?.toString().trim();
	if (!email) redirect(withReturnTo("/onboarding", returnTo));

	const identityName = [
		session.identity?.traits?.name?.first,
		session.identity?.traits?.name?.last,
	]
		.filter(Boolean)
		.join(" ");
	const omnibase = createServiceClient(session.identity.id);
	await omnibase.tenants.createTenant({
		name: identityName || email,
		billingEmail: email,
		type: "individual",
	});
	redirect(returnTo ?? "/projects");
}
