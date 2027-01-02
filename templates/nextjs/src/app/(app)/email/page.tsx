import { ResponseError } from "@omnibase/sdk";
import { EmailDomains, EmailSenders } from "@omnibase/shadcn";
import { TestEmailForm } from "@/components/test-email-form";
import { createClient } from "@/lib/server";
import {
	checkDomain,
	createDomain,
	createSender,
	deleteDomain,
	deleteSender,
	updateSender,
} from "./actions";

function unlessForbidden(error: unknown): null {
	if (error instanceof ResponseError && error.response.status === 403) {
		return null;
	}
	throw error;
}

export default async function EmailPage() {
	const { email } = await createClient();
	const [senderList, domainList] = await Promise.all([
		email.listEmailSenders().catch(unlessForbidden),
		email.listEmailDomains().catch(unlessForbidden),
	]);
	const senders = senderList?.senders ?? [];
	const domains = domainList?.domains ?? [];

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Email</h1>
				<p className="text-sm text-muted-foreground">
					Choose who this workspace's emails come from.
				</p>
			</div>
			{!senderList && !domainList && (
				<p className="text-sm text-muted-foreground">
					Ask a workspace owner for permission to manage email.
				</p>
			)}
			{senderList && (
				<>
					<EmailSenders
						senders={senders}
						domains={domains}
						onCreate={createSender}
						onUpdate={updateSender}
						onDelete={deleteSender}
					/>
					<TestEmailForm senders={senders.map((sender) => sender.name)} />
				</>
			)}
			{domainList && (
				<EmailDomains
					domains={domains}
					onCreate={createDomain}
					onCheck={checkDomain}
					onDelete={deleteDomain}
				/>
			)}
		</div>
	);
}
