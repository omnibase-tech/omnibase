import { TenantCreator } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { AcceptTerms } from "@/components/accept-terms";
import { safeReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";
import { hasActiveTenant, protectedRoute } from "@/lib/session";
import { hasAcceptedTerms } from "@/lib/terms";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function AuthErrorBanner({ error }: { error?: string }) {
	if (!error) return null;

	return (
		<div className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
			Unable to complete the request. Please try again.
		</div>
	);
}

export default async function OnboardingPage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const search = await searchParams;
	const returnTo = safeReturnTo(search.return_to);
	const session = await protectedRoute("/auth/login", returnTo);
	const destination = returnTo ?? "/";
	const authError =
		typeof search.auth_error === "string" ? search.auth_error : undefined;
	const token = typeof search.token === "string" ? search.token : undefined;

	if (!hasAcceptedTerms(session.identity.traits)) {
		return <AcceptTerms />;
	}

	if (hasActiveTenant(session)) {
		redirect(destination);
	}

	return (
		<div>
			<AuthErrorBanner error={authError} />
			<TenantCreator
				config={{
					createForm: {
						billingEmail: {
							defaultValue: session.identity?.traits.email,
						},
						organizationName: {
							defaultValue: [
								session.identity.traits.name?.first,
								session.identity.traits.name?.last,
							]
								.filter(Boolean)
								.join(" "),
						},
					},
					joinForm: {
						token: {
							defaultValue: token,
						},
					},
				}}
				formActions={{
					createOrganizationAction: async (formData: FormData) => {
						"use server";

						const organizationName = formData
							.get("organizationName")
							?.toString();
						const billingEmail = formData.get("billingEmail")?.toString();
						if (!organizationName || !billingEmail) return;

						const omnibase = await createClient();
						await omnibase.tenants.createTenant({
							name: organizationName,
							billingEmail: billingEmail,
							type: "organization",
						});

						redirect(destination);
					},
					async joinOrganizationAction(formData) {
						"use server";
						const token = formData.get("token")?.toString();
						if (!token) return;

						const omnibase = await createClient();
						await omnibase.tenants.invites.acceptInvite({ token });

						redirect(destination);
					},
				}}
			/>
		</div>
	);
}
