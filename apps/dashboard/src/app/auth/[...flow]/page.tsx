import { redirect } from "next/navigation";

export default async function AuthPage({
	params,
}: {
	params: Promise<{ flow: string[] }>;
}) {
	const { flow } = await params;
	if (flow?.[0] === "onboarding") redirect("/onboarding");
	redirect("/auth/login");
}
