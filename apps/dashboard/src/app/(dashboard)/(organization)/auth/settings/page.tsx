import { SettingsForm } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { formDataToSubmitBody, handleAuthFlowResult } from "@/lib/auth";
import { createClient } from "@/lib/server";
import { getSessionToken } from "@/lib/session";

export default async function page({
	searchParams,
}: {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const sessionToken = await getSessionToken();
	if (!sessionToken) {
		redirect("/auth/login");
	}

	const params = await searchParams;
	const flowId = typeof params.flow === "string" ? params.flow : undefined;
	const authError =
		typeof params.auth_error === "string" ? params.auth_error : undefined;
	const omnibase = await createClient();

	const flow = flowId
		? await omnibase.auth.getSettingsFlow({ id: flowId })
		: await omnibase.auth.createSettingsFlow({});

	return (
		<div className="max-w-3xl my-4 md:my-8 mx-auto">
			<div className="mx-4 md:mx-16 space-y-4">
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-xl font-bold">Account Settings</h1>
						<p className="text-muted-foreground">
							Manage your account details and authentication
						</p>
					</div>
				</div>
				{authError && (
					<div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
						Unable to complete the request. Please try again.
					</div>
				)}
				<div className="flex">
					<SettingsForm
						flow={flow}
						onSubmit={async (formData) => {
							"use server";
							const body = await formDataToSubmitBody(
								formData,
								undefined,
								flow,
							);
							const omnibase = await createClient();
							const result = await omnibase.auth.submitSettingsFlow({
								id: flow.id,
								body,
							});
							await handleAuthFlowResult("settings", result);
						}}
						sectionClassName="max-w-none"
						className="w-full"
					/>
				</div>
			</div>
		</div>
	);
}
