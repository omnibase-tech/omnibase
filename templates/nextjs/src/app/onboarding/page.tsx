import { TenantCreator } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { safeReturnTo } from "@/lib/return-to";
import { hasActiveTenant, protectedRoute } from "@/lib/session";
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
	if (hasActiveTenant(session)) redirect(returnTo ?? "/projects");

	const defaultName = [
		session.identity?.traits?.name?.first,
		session.identity?.traits?.name?.last,
	]
		.filter(Boolean)
		.join(" ");
	const token = typeof search.token === "string" ? search.token : undefined;

	return (
		<div className="mx-auto flex min-h-screen max-w-md items-center p-6">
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
					createOrganizationAction: createWorkspace,
					joinOrganizationAction: joinWorkspace,
				}}
			/>
		</div>
	);
}
