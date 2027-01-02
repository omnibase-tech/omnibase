import { EmailDomains } from "@omnibase/shadcn";
import type { OrganizationEmailDomain } from "@/lib/email-domains";
import { ManagedHostingError, managedHosting } from "@/lib/managed-hosting";
import { createServerClient } from "@/lib/server";
import { addDomain, checkDomain, deleteDomain } from "./actions";
import { MailboxForm } from "./mailbox-form";
import { SendingAddresses } from "./sending-addresses";

async function loadDomains() {
	try {
		return {
			domains:
				await managedHosting<OrganizationEmailDomain[]>("/email-domains"),
		};
	} catch (error) {
		if (error instanceof ManagedHostingError && error.status === 403) {
			return {
				problem: "You need permission to view this organization's domains.",
			};
		}
		console.error("Failed to load email domains:", error);
		return { problem: "Couldn't load email domains. Try again in a minute." };
	}
}

async function loadProjects() {
	const db = await createServerClient();
	const { data, error } = await db
		.from("projects")
		.select("id, name")
		.order("name");
	if (error) console.error("Failed to load projects:", error);
	return data ?? [];
}

export default async function EmailPage() {
	const [email, projects] = await Promise.all([loadDomains(), loadProjects()]);

	return (
		<div className="max-w-5xl my-4 md:my-8 mx-auto">
			<div className="mx-4 md:mx-16 space-y-4">
				<div>
					<h1 className="text-xl font-bold tracking-tight">Email</h1>
					<p className="text-muted-foreground">
						Add a domain once, then send from it in any project.
					</p>
				</div>
				{"problem" in email ? (
					<p className="rounded-sm border p-4 text-sm">{email.problem}</p>
				) : (
					<>
						<SendingAddresses domains={email.domains} projects={projects} />
						<EmailDomains
							domains={email.domains.map((domain) => ({
								id: domain.domain_id,
								domain: domain.domain,
								status: domain.status,
								records: domain.records,
							}))}
							settings={Object.fromEntries(
								email.domains.map((domain) => [
									domain.domain_id,
									<MailboxForm
										key={`${domain.domain_id}-${domain.mailbox}`}
										domainId={domain.domain_id}
										domain={domain.domain}
										mailbox={domain.mailbox}
									/>,
								]),
							)}
							removeWarning="Projects that use this domain go back to the organization's default, or the shared address. You can delete its DNS records afterwards."
							onCreate={addDomain}
							onCheck={checkDomain}
							onDelete={deleteDomain}
						/>
					</>
				)}
			</div>
		</div>
	);
}
