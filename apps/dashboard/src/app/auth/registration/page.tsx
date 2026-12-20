import type { AuthFlow } from "@omnibase/sdk";
import { RegistrationForm } from "@omnibase/shadcn";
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

	let flow: AuthFlow;
	if (flowId) {
		flow = await omnibase.auth.getAuthFlow({
			type: "registration",
			id: flowId,
		});
	} else {
		flow = await omnibase.auth.createAuthFlow({
			type: "registration",
			body: {
				returnTo: `${process.env.NEXT_PUBLIC_WEBSITE_URL}${withReturnTo("/auth/callback", returnTo)}`,
			},
		});
	}

	return (
		<div>
			<RegistrationForm
				className="shadow-xl lg:shadow-none bg-card lg:bg-transparent"
				variant="plain"
				flow={flow}
				login_url={withReturnTo("/auth/login", returnTo)}
				Header={
					<div className="flex flex-col gap-1">
						<span className="text-2xl">Get started</span>
						<span className="text-xs font-light text-muted-foreground">
							Continue where you left off.
						</span>
					</div>
				}
				onSubmit={async (formData) => {
					"use server";
					const body = await formDataToSubmitBody(
						formData,
						flow.sessionTokenExchangeCode,
						flow,
					);
					const omnibase = await createClient();
					const result = await omnibase.auth.submitAuthFlow({
						type: "registration",
						id: flow.id,
						body,
					});
					await handleAuthFlowResult(
						"registration",
						result,
						withReturnTo("/onboarding", returnTo),
						returnTo,
					);
				}}
			/>
		</div>
	);
}
