import { LoginForm } from "@omnibase/shadcn";
import { formDataToSubmitBody, handleAuthFlowResult } from "@/lib/auth";
import { safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function LoginPage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const returnTo = safeReturnTo((await searchParams).return_to);
	const websiteUrl =
		process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:3000";
	const omnibase = await createClient();
	const flow = await omnibase.auth.createAuthFlow({
		type: "login",
		body: {
			returnTo: `${websiteUrl}${withReturnTo("/auth/callback", returnTo)}`,
		},
	});

	return (
		<LoginForm
			variant="plain"
			flow={flow}
			register_url={withReturnTo("/auth/registration", returnTo)}
			recovery_url={withReturnTo("/auth/recovery", returnTo)}
			Header={
				<div className="flex flex-col gap-1">
					<span className="text-2xl">Welcome back</span>
					<span className="text-xs font-light text-muted-foreground">
						Sign in to continue to your workspace.
					</span>
				</div>
			}
			onSubmit={async (formData) => {
				"use server";
				const body = await formDataToSubmitBody(formData, flow);
				const omnibase = await createClient();
				const result = await omnibase.auth.submitAuthFlow({
					type: "login",
					id: flow.id,
					body,
				});
				await handleAuthFlowResult("login", result, "/onboarding", returnTo);
			}}
		/>
	);
}
