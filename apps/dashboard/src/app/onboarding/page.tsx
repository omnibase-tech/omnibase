import { TenantCreator } from "@omnibase/shadcn";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AcceptTerms } from "@/components/accept-terms";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { findFreeOrganization } from "@/lib/free-organization";
import { onboardingErrorMessage } from "@/lib/onboarding";
import { safeReturnTo } from "@/lib/return-to";
import { createServiceDatabase } from "@/lib/server";
import { hasActiveTenant, protectedRoute } from "@/lib/session";
import { hasAcceptedTerms } from "@/lib/terms";
import { createOrganization, joinOrganization } from "./actions";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

async function loadFreeOrganization(userId: string) {
	try {
		return await findFreeOrganization(createServiceDatabase(), userId);
	} catch (error) {
		console.error("Failed to check for a Free organization:", error);
		return undefined;
	}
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
	const error = onboardingErrorMessage(search.error);
	const token = typeof search.token === "string" ? search.token : undefined;

	if (!hasAcceptedTerms(session.identity.traits)) {
		return <AcceptTerms />;
	}

	const inOrganization = hasActiveTenant(session);
	if (inOrganization && search.new !== "1" && !token) {
		redirect(destination);
	}

	const freeOrganization = inOrganization
		? await loadFreeOrganization(session.identity.id)
		: undefined;

	return (
		<div className="w-full max-w-md space-y-4">
			{error && (
				<Alert variant="destructive">
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}
			{freeOrganization && (
				<Alert>
					<AlertTitle>{freeOrganization.name} is on the Free plan</AlertTitle>
					<AlertDescription>
						You can be in one Free organization. Move it to pay as you go, or
						leave it, before you create another. You can still join
						organizations on pay as you go.
					</AlertDescription>
				</Alert>
			)}
			<TenantCreator
				config={{
					defaultMode: freeOrganization ? "join" : "create",
					createForm: {
						billingEmail: {
							defaultValue: session.identity.traits.email,
						},
						organizationName: {
							defaultValue: inOrganization
								? ""
								: [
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
					createOrganizationAction: createOrganization.bind(null, returnTo),
					joinOrganizationAction: joinOrganization.bind(null, returnTo),
				}}
			/>
			{inOrganization && (
				<Button asChild variant="ghost" className="w-full">
					<Link href={destination}>Back to dashboard</Link>
				</Button>
			)}
		</div>
	);
}
