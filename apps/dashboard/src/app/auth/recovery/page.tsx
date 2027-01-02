import type { AuthFlow } from "@omnibase/sdk";
import { RecoveryForm } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { formDataToSubmitBody, handleAuthFlowResult } from "@/lib/auth";
import { safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function RecoveryPage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const params = await searchParams;
	const flowId = typeof params.flow === "string" ? params.flow : undefined;
	const returnTo = safeReturnTo(params.return_to);
	const loginUrl = withReturnTo("/auth/login", returnTo);
	const omnibase = await createClient();

	let flow: AuthFlow;
	try {
		flow = flowId
			? await omnibase.auth.getAuthFlow({ type: "recovery", id: flowId })
			: await omnibase.auth.createAuthFlow({ type: "recovery", body: {} });
	} catch {
		redirect(loginUrl);
	}

	return (
		<div>
			<RecoveryForm
				className="shadow-xl lg:shadow-none bg-card lg:bg-transparent"
				variant="plain"
				flow={flow}
				login_url={loginUrl}
				Header={
					<div className="flex flex-col gap-1">
						<span className="text-2xl">Reset your password</span>
						<span className="text-xs font-light text-muted-foreground">
							{flow.state === "sent_email"
								? "Enter the code we emailed you."
								: "We'll email you a code to sign in and choose a new one."}
						</span>
					</div>
				}
				onSubmit={async (formData) => {
					"use server";
					const body = await formDataToSubmitBody(formData, flow);
					const omnibase = await createClient();
					const result = await omnibase.auth.submitAuthFlow({
						type: "recovery",
						id: flow.id,
						body,
					});
					await handleAuthFlowResult("recovery", result, "/", returnTo);
				}}
			/>
		</div>
	);
}
