import { ResponseError } from "@omnibase/sdk";
import { EmailDomains, EmailSenders } from "@omnibase/shadcn";
import Link from "next/link";
import {
	BranchUnavailableError,
	createBranchClient,
} from "@/lib/branch-client";
import {
	checkDomain,
	createSender,
	deleteDomain,
	deleteSender,
	updateSender,
} from "./actions";

async function loadEmail(projectId: string, branchName: string) {
	try {
		const { email } = await createBranchClient(projectId, branchName);
		const [{ senders }, { domains }] = await Promise.all([
			email.listEmailSenders(),
			email.listEmailDomains(),
		]);
		return { senders: senders ?? [], domains: domains ?? [] };
	} catch (error) {
		if (error instanceof BranchUnavailableError) {
			return { problem: error.message };
		}
		if (error instanceof ResponseError && error.response.status === 404) {
			return {
				problem:
					"This branch runs an older API version. Update it to use email senders and domains.",
			};
		}
		console.error("Failed to load branch email settings:", error);
		return { problem: "Couldn't load email settings. Try again in a minute." };
	}
}

export default async function EmailPage({
	params,
}: {
	params: Promise<{ project_id: string; project_branch: string }>;
}) {
	const { project_id, project_branch } = await params;
	const email = await loadEmail(project_id, project_branch);

	return (
		<div className="max-w-5xl my-4 md:my-8 mx-auto">
			<div className="mx-4 md:mx-16 space-y-4">
				<div>
					<h1 className="text-xl font-bold tracking-tight">Email</h1>
					<p className="text-muted-foreground">
						Emails come from your organization's domain, which you can change on
						its{" "}
						<Link href="/email" className="underline underline-offset-4">
							Email page
						</Link>
						. Use senders to keep each kind of email's reputation separate.
					</p>
				</div>
				{"problem" in email ? (
					<p className="rounded-sm border p-4 text-sm">{email.problem}</p>
				) : (
					<>
						<EmailSenders
							senders={email.senders}
							domains={email.domains}
							defaultAddressLabel="This project's address"
							onCreate={createSender.bind(null, project_id, project_branch)}
							onUpdate={updateSender.bind(null, project_id, project_branch)}
							onDelete={deleteSender.bind(null, project_id, project_branch)}
						/>
						{email.domains.length > 0 && (
							<EmailDomains
								domains={email.domains}
								onCheck={checkDomain.bind(null, project_id, project_branch)}
								onDelete={deleteDomain.bind(null, project_id, project_branch)}
							/>
						)}
					</>
				)}
			</div>
		</div>
	);
}
