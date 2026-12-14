import type { AuthFlow } from "@omnibase/sdk";
import { RecoveryForm } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { formDataToSubmitBody, handleAuthFlowResult } from "@/lib/auth";
import { createClient } from "@/lib/server";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function RecoveryPage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const params = await searchParams;
	const flowId = typeof params.flow === "string" ? params.flow : undefined;
	const omnibase = await createClient();

	let flow: AuthFlow;
	try {
		flow = flowId
			? await omnibase.auth.getAuthFlow({ type: "recovery", id: flowId })
			: await omnibase.auth.createAuthFlow({ type: "recovery", body: {} });
	} catch {
		redirect("/auth/login");
	}

	return (
		<div>
			<RecoveryForm
				flow={flow}
				onSubmit={async (formData) => {
					"use server";
					const body = await formDataToSubmitBody(
						formData,
						flow.sessionTokenExchangeCode,
					);
					const omnibase = await createClient();
					const result = await omnibase.auth.submitAuthFlow({
						type: "recovery",
						id: flow.id,
						body,
					});
					await handleAuthFlowResult("recovery", result);
				}}
			/>
		</div>
	);
}
