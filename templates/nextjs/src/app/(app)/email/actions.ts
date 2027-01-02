"use server";

import type {
	CreateEmailSenderRequest,
	UpdateEmailSenderRequest,
} from "@omnibase/sdk";
import { revalidatePath } from "next/cache";
import { apiErrorMessage } from "@/lib/api-error";
import { createClient } from "@/lib/server";

type EmailClient = Awaited<ReturnType<typeof createClient>>["email"];

async function change(
	fallback: string,
	run: (email: EmailClient) => Promise<unknown>,
): Promise<{ error?: string }> {
	try {
		const { email } = await createClient();
		await run(email);
	} catch (error) {
		return { error: await apiErrorMessage(error, fallback) };
	}
	revalidatePath("/email");
	return {};
}

export async function createSender(sender: CreateEmailSenderRequest) {
	return change("Couldn't create the sender", (email) =>
		email.createEmailSender(sender),
	);
}

export async function updateSender(
	senderId: string,
	settings: UpdateEmailSenderRequest,
) {
	return change("Couldn't save the sender", (email) =>
		email.updateEmailSender({ senderId, body: settings }),
	);
}

export async function deleteSender(senderId: string) {
	return change("Couldn't remove the sender", (email) =>
		email.deleteEmailSender({ senderId }),
	);
}

export async function createDomain(domain: string) {
	return change("Couldn't add the domain", (email) =>
		email.createEmailDomain({ domain }),
	);
}

export async function checkDomain(domainId: string) {
	return change("Couldn't check the domain", (email) =>
		email.checkEmailDomain({ domainId }),
	);
}

export async function deleteDomain(domainId: string) {
	return change("Couldn't remove the domain", (email) =>
		email.deleteEmailDomain({ domainId }),
	);
}

export async function sendTestEmail(
	_: { message: string } | null,
	formData: FormData,
): Promise<{ message: string }> {
	const omnibase = await createClient();
	const { identity } = await omnibase.auth.getSession();
	const to = identity?.traits?.email;
	if (typeof to !== "string") {
		return { message: "Your account has no email address" };
	}
	const sender = formData.get("sender")?.toString();
	try {
		await omnibase.email.sendEmailHTML({
			to,
			subject: "Test email",
			body: "<p>This sender works.</p>",
			plain: "This sender works.",
			...(sender && { sender }),
		});
	} catch (error) {
		return {
			message: await apiErrorMessage(error, "Couldn't send the test email"),
		};
	}
	return { message: `Sent to ${to}` };
}
