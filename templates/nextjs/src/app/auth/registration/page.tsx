import type { AuthFlow } from "@omnibase/sdk";
import { RegistrationForm } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { formDataToSubmitBody, handleAuthFlowResult } from "@/lib/auth";
import { safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";

export default async function RegisterPage({
	searchParams,
}: {
	searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
	const omnibase = await createClient();
	const { flow: flowId, return_to } = await searchParams;
	const returnTo = safeReturnTo(return_to);
	const websiteUrl =
		process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://127.0.0.1:3000";

	let flow: AuthFlow;
	try {
		flow = flowId
			? await omnibase.auth.getAuthFlow({ type: "registration", id: flowId })
			: await omnibase.auth.createAuthFlow({
					type: "registration",
					body: {
						returnTo: `${websiteUrl}${withReturnTo("/auth/callback", returnTo)}`,
					},
				});
	} catch {
		redirect(withReturnTo("/auth/login", returnTo));
	}

	return (
		<RegistrationForm
			variant="plain"
			flow={flow}
			login_url={withReturnTo("/auth/login", returnTo)}
			Header={
				<div className="flex flex-col gap-1">
					<span className="text-2xl">Create your account</span>
					<span className="text-xs font-light text-muted-foreground">
						Start building with Omnibase in minutes.
					</span>
				</div>
			}
			onSubmit={async (formData) => {
				"use server";
				const body = await formDataToSubmitBody(formData, flow);
				const omnibase = await createClient();
				const result = await omnibase.auth.submitAuthFlow({
					type: "registration",
					id: flow.id,
					body,
				});
				await handleAuthFlowResult(
					"registration",
					result,
					"/onboarding",
					returnTo,
				);
			}}
		/>
	);
}
