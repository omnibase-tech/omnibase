import { LoginForm } from "@omnibase/shadcn";
import { formDataToSubmitBody, handleAuthFlowResult } from "@/lib/auth";
import { createClient } from "@/lib/server";

export default async function LoginPage() {
	const omnibase = await createClient();
	const flow = await omnibase.auth.createAuthFlow({
		type: "login",
		body: { returnTo: `${process.env.NEXT_PUBLIC_WEBSITE_URL}/auth/callback` },
	});

	return (
		<div>
			<LoginForm
				className="shadow-xl lg:shadow-none bg-card lg:bg-transparent"
				variant="plain"
				onSubmit={async (formData) => {
					"use server";
					const body = await formDataToSubmitBody(
						formData,
						flow.sessionTokenExchangeCode,
					);
					const omnibase = await createClient();
					const result = await omnibase.auth.submitAuthFlow({
						type: "login",
						id: flow.id,
						body,
					});
					await handleAuthFlowResult("login", result, "/auth/onboarding");
				}}
				flow={flow}
				register_url="/auth/registration"
				Header={
					<div className="flex flex-col gap-1">
						<span className="text-2xl">Get started</span>
						<span className="text-xs font-light text-muted-foreground">
							Continue where you left off.
						</span>
					</div>
				}
			/>
		</div>
	);
}
