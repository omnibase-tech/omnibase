"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";
import { OIDC_INIT_CODE_COOKIE, SESSION_TOKEN_COOKIE } from "@/lib/session";

export async function logout(): Promise<never> {
	const store = await cookies();
	const cookieHeader = store
		.getAll()
		.map((cookie) => `${cookie.name}=${cookie.value}`)
		.join("; ");

	if (cookieHeader) {
		try {
			const omnibase = await createClient();
			await omnibase.auth.logout({ cookie: cookieHeader });
		} catch {
			// Clear local cookies even when the upstream logout fails.
		}
	}

	store.delete(SESSION_TOKEN_COOKIE);
	store.delete(OIDC_INIT_CODE_COOKIE);
	redirect("/auth/login");
}

export async function newWorkspace(): Promise<never> {
	redirect("/onboarding?new=1");
}

export async function switchWorkspace(formData: FormData): Promise<void> {
	const tenantId =
		formData.get("tenant_id")?.toString() ??
		formData.get("tenantId")?.toString();
	if (!tenantId) return;
	const omnibase = await createClient();
	await omnibase.tenants.switchActiveTenant({ tenantId });
	revalidatePath("/", "layout");
	redirect("/projects");
}
