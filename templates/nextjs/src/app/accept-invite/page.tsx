import { TenantCreator } from "@omnibase/shadcn";
import { safeReturnTo } from "@/lib/return-to";
import { protectedRoute } from "@/lib/session";
import { createWorkspace, joinWorkspace } from "@/app/onboarding/actions";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function AcceptInvitePage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const search = await searchParams;
	const token = typeof search.token === "string" ? search.token : undefined;
	const returnTo = safeReturnTo(
		token
			? `/accept-invite?token=${encodeURIComponent(token)}`
			: "/accept-invite",
	);
	const session = await protectedRoute("/auth/login", returnTo);

	return (
		<div className="mx-auto flex min-h-screen max-w-md items-center p-6">
			<TenantCreator
				config={{
					defaultMode: "join",
					createOrganizationText: "Create workspace",
					joinOrganizationText: "Join workspace",
					createForm: {
						organizationName: {
							label: "Workspace name",
							placeholder: "Acme Inc",
						},
						billingEmail: {
							label: "Billing email",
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
					createOrganizationAction: createWorkspace.bind(null, undefined),
					joinOrganizationAction: joinWorkspace.bind(null, undefined),
				}}
			/>
		</div>
	);
}
