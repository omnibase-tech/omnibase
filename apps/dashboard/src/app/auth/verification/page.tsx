import type { AuthFlow } from "@omnibase/sdk";
import { VerificationForm } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import {
	formDataToSubmitBody,
	handleAuthFlowResult,
	redirectSameOrigin,
} from "@/lib/auth";
import { safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function VerificationPage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const params = await searchParams;
	const flowId = typeof params.flow === "string" ? params.flow : undefined;
	const returnTo = safeReturnTo(params.return_to);
	if (!flowId) redirect(withReturnTo("/auth/login", returnTo));

	const omnibase = await createClient();

	let flow: AuthFlow;
	try {
		flow = await omnibase.auth.getAuthFlow({
			type: "verification",
			id: flowId,
		});
	} catch {
		redirect(withReturnTo("/auth/login", returnTo));
	}

	return (
		<div>
			<VerificationForm
				flow={flow}
				onNavigate={async (href: string) => {
					"use server";
					await redirectSameOrigin(href);
				}}
				onSubmit={async (formData) => {
					"use server";
					const body = await formDataToSubmitBody(
						formData,
						flow.sessionTokenExchangeCode,
					);
					const omnibase = await createClient();
					const result = await omnibase.auth.submitAuthFlow({
						type: "verification",
						id: flow.id,
						body,
					});
					await handleAuthFlowResult(
						"verification",
						result,
						returnTo ? withReturnTo("/onboarding", returnTo) : "/",
						returnTo,
					);
				}}
			/>
		</div>
	);
}
