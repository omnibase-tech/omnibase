import { TenantCreator } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { safeReturnTo } from "@/lib/return-to";
import { hasActiveTenant, protectedRoute } from "@/lib/session";
// For personal workspaces, uncomment:
// import { Button } from "@/components/ui/button";
// import { createPersonalWorkspace } from "./actions";
import { createWorkspace, joinWorkspace } from "./actions";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function OnboardingPage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const search = await searchParams;
	const returnTo = safeReturnTo(search.return_to);
	const session = await protectedRoute("/auth/login", returnTo);
	const creatingWorkspace = search.new === "1";
	if (!creatingWorkspace && hasActiveTenant(session)) {
		redirect(returnTo ?? "/projects");
	}

	const defaultName = [
		session.identity?.traits?.name?.first,
		session.identity?.traits?.name?.last,
	]
		.filter(Boolean)
		.join(" ");
	const token = typeof search.token === "string" ? search.token : undefined;
	const createWorkspaceAction = createWorkspace.bind(null, returnTo);
	const joinWorkspaceAction = joinWorkspace.bind(null, returnTo);

	return (
		<div className="mx-auto flex min-h-screen max-w-md items-center p-6">
			{/*
				Personal workspace alternative (non-organization tenant):
				replace the TenantCreator below with this form to create an
				individual tenant from the signed-in user's email.

				<form action={createPersonalWorkspace.bind(null, returnTo)}>
					<input
						type="hidden"
						name="email"
						value={session.identity?.traits?.email ?? ""}
					/>
					<Button type="submit">Continue with your email</Button>
				</form>
			*/}
			<TenantCreator
				config={{
					createOrganizationText: "Create workspace",
					joinOrganizationText: "Join workspace",
					createForm: {
						organizationName: {
							label: "Workspace name",
							placeholder: "Acme Inc",
							defaultValue: defaultName,
						},
						billingEmail: {
							label: "Billing email",
							placeholder: "billing@acme.com",
							defaultValue: session.identity?.traits?.email ?? "",
						},
					},
					joinForm: {
						token: {
							label: "Invitation token",
							placeholder: "Paste your invite token",
							defaultValue: token,
						},
					},
				}}
				formActions={{
					createOrganizationAction: createWorkspaceAction,
					joinOrganizationAction: joinWorkspaceAction,
				}}
			/>
		</div>
	);
}
