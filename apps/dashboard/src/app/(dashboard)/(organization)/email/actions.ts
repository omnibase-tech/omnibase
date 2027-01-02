"use server";

import { revalidatePath } from "next/cache";
import { ManagedHostingError, managedHosting } from "@/lib/managed-hosting";

async function change(
	path: string,
	method: string,
	body?: unknown,
): Promise<{ error?: string }> {
	try {
		await managedHosting(`/email-domains${path}`, { method, body });
	} catch (error) {
		if (error instanceof ManagedHostingError) return { error: error.message };
		console.error("Failed to change email domains:", error);
		return { error: "Something went wrong. Try again in a minute." };
	}
	revalidatePath("/email");
	return {};
}

export async function addDomain(domain: string) {
	return change("", "POST", { domain });
}

export async function checkDomain(domainId: string) {
	return change(`/${encodeURIComponent(domainId)}/check`, "POST");
}

export async function deleteDomain(domainId: string) {
	return change(`/${encodeURIComponent(domainId)}`, "DELETE");
}

export async function setMailbox(domainId: string, mailbox: string) {
	return change(`/${encodeURIComponent(domainId)}`, "PATCH", { mailbox });
}

export async function setDefaultDomain(
	domainId: string | null,
	currentId: string | null,
) {
	if (domainId) {
		return change(`/${encodeURIComponent(domainId)}`, "PATCH", {
			is_default: true,
		});
	}
	if (!currentId) return {};
	return change(`/${encodeURIComponent(currentId)}`, "PATCH", {
		is_default: false,
	});
}

export async function setProjectDomain(
	projectId: string,
	domainId: string | null,
) {
	return change(`/projects/${encodeURIComponent(projectId)}`, "PUT", {
		domain_id: domainId,
	});
}
