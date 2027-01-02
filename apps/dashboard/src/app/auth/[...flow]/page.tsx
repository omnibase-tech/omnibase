import { redirect } from "next/navigation";
import { onboardingPath } from "@/lib/onboarding";

export default async function AuthPage({
	params,
	searchParams,
}: {
	params: Promise<{ flow: string[] }>;
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const { flow } = await params;
	const { token } = await searchParams;
	if (flow?.[0] === "onboarding") {
		redirect(
			typeof token === "string" ? onboardingPath({ token }) : "/onboarding",
		);
	}
	redirect("/auth/login");
}
