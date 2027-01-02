import type { AuthFlow } from "@omnibase/sdk";
import { VerificationForm } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import {
	formDataToSubmitBody,
	handleAuthFlowResult,
	redirectSameOrigin,
} from "@/lib/auth";
import { returnToFromUrl, safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";
import { getSessionToken } from "@/lib/session";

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

	if (flow.state === "passed_challenge" && !(await getSessionToken())) {
		redirect(
			withReturnTo(
				"/auth/login?verified=true",
				returnTo ?? returnToFromUrl(flow.returnTo),
			),
		);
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
					const body = await formDataToSubmitBody(formData, flow);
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
