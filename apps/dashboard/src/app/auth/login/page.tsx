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
	const params = await searchParams;
	const returnTo = safeReturnTo(params.return_to);
	const verified = params.verified === "true";
	const omnibase = await createClient();
	const flow = await omnibase.auth.createAuthFlow({
		type: "login",
		body: {
			returnTo: `${process.env.NEXT_PUBLIC_WEBSITE_URL}${withReturnTo("/auth/callback", returnTo)}`,
		},
	});

	return (
		<div>
			<LoginForm
				className="shadow-xl lg:shadow-none bg-card lg:bg-transparent"
				variant="plain"
				onSubmit={async (formData) => {
					"use server";
					const body = await formDataToSubmitBody(formData, flow);
					const omnibase = await createClient();
					const result = await omnibase.auth.submitAuthFlow({
						type: "login",
						id: flow.id,
						body,
					});
					await handleAuthFlowResult(
						"login",
						result,
						withReturnTo("/onboarding", returnTo),
						returnTo,
					);
				}}
				flow={flow}
				register_url={withReturnTo("/auth/registration", returnTo)}
				Header={
					<div className="flex flex-col gap-1">
						<span className="text-2xl">Get started</span>
						<span className="text-xs font-light text-muted-foreground">
							{verified
								? "Your email is verified. Sign in to continue."
								: "Continue where you left off."}
						</span>
					</div>
				}
			/>
		</div>
	);
}
