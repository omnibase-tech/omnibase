import { SettingsForm } from "@omnibase/shadcn";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formDataToSubmitBody, handleAuthFlowResult } from "@/lib/auth";
import { createClient } from "@/lib/server";
import { getSessionToken } from "@/lib/session";

export default async function AuthSettingsPage({
	searchParams,
}: {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const sessionToken = await getSessionToken();
	if (!sessionToken) redirect("/auth/login");

	const params = await searchParams;
	const flowId = typeof params.flow === "string" ? params.flow : undefined;
	const omnibase = await createClient();
	let flow: Awaited<ReturnType<typeof omnibase.auth.createSettingsFlow>>;
	try {
		flow = flowId
			? await omnibase.auth.getSettingsFlow({ id: flowId })
			: await omnibase.auth.createSettingsFlow({});
	} catch {
		redirect("/auth/login");
	}

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-xl font-bold">Account settings</h1>
				<p className="text-muted-foreground">
					Manage your profile, password, and authentication methods
				</p>
			</div>
			<SettingsForm
				flow={flow}
				sectionClassName="max-w-none"
				className="w-full"
				onSubmit={async (formData) => {
					"use server";
					const body = await formDataToSubmitBody(formData, flow);
					const omnibase = await createClient();
					const result = await omnibase.auth.submitSettingsFlow({
						id: flow.id,
						body,
					});
					await handleAuthFlowResult("settings", result, "/settings");
				}}
			/>
			<Link
				href="/projects"
				className="block text-center text-sm font-medium underline-offset-4 hover:underline"
			>
				Go to your workspace
			</Link>
		</div>
	);
}
