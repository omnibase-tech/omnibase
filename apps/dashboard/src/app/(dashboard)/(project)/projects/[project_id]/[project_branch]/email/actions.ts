"use server";

import type {
	CreateEmailSenderRequest,
	UpdateEmailSenderRequest,
} from "@omnibase/sdk";
import { revalidatePath } from "next/cache";
import { apiErrorMessage } from "@/lib/api-error";
import {
	BranchUnavailableError,
	createBranchClient,
} from "@/lib/branch-client";

type BranchEmail = Awaited<ReturnType<typeof createBranchClient>>["email"];

async function change(
	projectId: string,
	branchName: string,
	fallback: string,
	run: (email: BranchEmail) => Promise<unknown>,
): Promise<{ error?: string }> {
	try {
		const { email } = await createBranchClient(projectId, branchName);
		await run(email);
	} catch (error) {
		if (error instanceof BranchUnavailableError) {
			return { error: error.message };
		}
		return { error: await apiErrorMessage(error, fallback) };
	}
	revalidatePath(`/projects/${projectId}/${branchName}/email`);
	return {};
}

export async function createSender(
	projectId: string,
	branchName: string,
	sender: CreateEmailSenderRequest,
) {
	return change(projectId, branchName, "Couldn't create the sender", (email) =>
		email.createEmailSender(sender),
	);
}

export async function updateSender(
	projectId: string,
	branchName: string,
	senderId: string,
	settings: UpdateEmailSenderRequest,
) {
	return change(projectId, branchName, "Couldn't save the sender", (email) =>
		email.updateEmailSender({ senderId, body: settings }),
	);
}

export async function deleteSender(
	projectId: string,
	branchName: string,
	senderId: string,
) {
	return change(projectId, branchName, "Couldn't remove the sender", (email) =>
		email.deleteEmailSender({ senderId }),
	);
}

export async function createDomain(
	projectId: string,
	branchName: string,
	domain: string,
) {
	return change(projectId, branchName, "Couldn't add the domain", (email) =>
		email.createEmailDomain({ domain }),
	);
}

export async function checkDomain(
	projectId: string,
	branchName: string,
	domainId: string,
) {
	return change(projectId, branchName, "Couldn't check the domain", (email) =>
		email.checkEmailDomain({ domainId }),
	);
}

export async function deleteDomain(
	projectId: string,
	branchName: string,
	domainId: string,
) {
	return change(projectId, branchName, "Couldn't remove the domain", (email) =>
		email.deleteEmailDomain({ domainId }),
	);
}
