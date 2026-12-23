export async function sendWelcomeEmail({
	to,
	name,
	workspaceName,
	tenantId,
}: {
	to: string;
	name: string;
	workspaceName: string;
	tenantId: string;
}): Promise<void> {
	const { createClient } = await import("@/lib/server");
	const omnibase = await createClient();
	await omnibase.email.sendEmail({
		to,
		templateType: "welcome",
		data: {
			Name: name,
			WorkspaceName: workspaceName,
			WorkspaceId: tenantId,
			WorkspaceURL: process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:3000",
		},
	});
}
