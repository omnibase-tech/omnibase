import type {
	EmailDomain,
	EmailSender,
	UpdateEmailSenderRequest,
} from "@omnibase/sdk";

export const PROJECT_ADDRESS = "project";

export interface SenderForm {
	name: string;
	fromName: string;
	domainId: string;
	mailbox: string;
	isDefault: boolean;
}

export function senderForm(sender?: EmailSender): SenderForm {
	return {
		name: sender?.name ?? "",
		fromName: sender?.fromName ?? "",
		domainId: sender?.domainId ?? PROJECT_ADDRESS,
		mailbox: sender?.fromEmail?.split("@")[0] ?? "",
		isDefault: sender?.isDefault ?? false,
	};
}

export function senderSettings(
	form: SenderForm,
	domains: EmailDomain[],
): UpdateEmailSenderRequest {
	const domain = domains.find((item) => item.id === form.domainId);
	const mailbox = form.mailbox.trim();
	return {
		fromName: form.fromName.trim(),
		isDefault: form.isDefault,
		...(domain && { domainId: domain.id }),
		...(domain && mailbox && { fromEmail: `${mailbox}@${domain.domain}` }),
	};
}

export function isSenderName(name: string): boolean {
	return /^[a-z0-9]([a-z0-9-]{0,48}[a-z0-9])?$/.test(name);
}
