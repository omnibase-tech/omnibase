import type { EmailDNSRecord, EmailDomain } from "@omnibase/sdk";

export const sharedAddress = "noreply@omnibase-projects.app";

export interface OrganizationEmailDomain {
	domain_id: string;
	domain: string;
	status: EmailDomain["status"];
	records: EmailDNSRecord[];
	mailbox: string;
	is_default: boolean;
	projects: { id: string; name: string }[];
}

export function domainAddress(domain: OrganizationEmailDomain) {
	return `${domain.mailbox}@${domain.domain}`;
}

export function defaultDomain(domains: OrganizationEmailDomain[]) {
	return domains.find((domain) => domain.is_default);
}

export function projectDomain(
	domains: OrganizationEmailDomain[],
	projectId: string,
) {
	return domains.find((domain) =>
		domain.projects.some((project) => project.id === projectId),
	);
}

export function sendingAddress(
	domains: OrganizationEmailDomain[],
	projectId?: string,
) {
	const verified = [
		projectId ? projectDomain(domains, projectId) : undefined,
		defaultDomain(domains),
	].find((domain) => domain?.status === "verified");
	return verified ? domainAddress(verified) : sharedAddress;
}
