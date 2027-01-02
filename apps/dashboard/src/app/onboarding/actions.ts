"use server";

import { ResponseError } from "@omnibase/sdk";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
	findFreeOrganization,
	isInviteToFreeOrganization,
} from "@/lib/free-organization";
import {
	inviteError,
	type OnboardingError,
	onboardingPath,
} from "@/lib/onboarding";
import { createServiceClient, createServiceDatabase } from "@/lib/server";
import { protectedRoute } from "@/lib/session";

async function tryCreate(
	userId: string,
	name: string,
	billingEmail: string,
): Promise<OnboardingError | undefined> {
	try {
		if (await findFreeOrganization(createServiceDatabase(), userId)) {
			return "create_free";
		}
		await createServiceClient(userId).tenants.createTenant({
			name,
			billingEmail,
			type: "organization",
		});
	} catch (error) {
		console.error("Failed to create an organization:", error);
		return "failed";
	}
}

async function tryJoin(
	userId: string,
	token: string,
): Promise<OnboardingError | undefined> {
	try {
		const db = createServiceDatabase();
		if (
			(await isInviteToFreeOrganization(db, token)) &&
			(await findFreeOrganization(db, userId))
		) {
			return "join_free";
		}
		await createServiceClient(userId).tenants.invites.acceptInvite({ token });
	} catch (error) {
		console.error("Failed to join an organization:", error);
		return inviteError(
			error instanceof ResponseError ? error.response.status : undefined,
		);
	}
}

export async function createOrganization(
	returnTo: string | undefined,
	formData: FormData,
): Promise<void> {
	const name = formData.get("organizationName")?.toString().trim();
	const billingEmail = formData.get("billingEmail")?.toString().trim();
	if (!name || !billingEmail) return;

	const { identity } = await protectedRoute("/auth/login", returnTo);
	const error = await tryCreate(identity.id, name, billingEmail);
	if (error) redirect(onboardingPath({ error, returnTo }));
	revalidatePath("/", "layout");
	redirect(returnTo ?? "/");
}

export async function joinOrganization(
	returnTo: string | undefined,
	formData: FormData,
): Promise<void> {
	const token = formData.get("token")?.toString().trim();
	if (!token) return;

	const { identity } = await protectedRoute("/auth/login", returnTo);
	const error = await tryJoin(identity.id, token);
	if (error) redirect(onboardingPath({ error, token, returnTo }));
	revalidatePath("/", "layout");
	redirect(returnTo ?? "/");
}
