import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AcceptTerms } from "@/components/accept-terms";
import { withReturnTo } from "@/lib/return-to";
import {
	currentReturnTo,
	hasActiveTenant,
	protectedRoute,
} from "@/lib/session";
import { hasAcceptedTerms } from "@/lib/terms";

export const metadata: Metadata = {
	title: "Omnibase Dashboard",
	description: "Manage your organization and projects",
};

interface ProjectLayoutProps {
	children: React.ReactNode;
}

export default async function ProjectGroupLayout({
	children,
}: ProjectLayoutProps) {
	const session = await protectedRoute("/auth/login");
	if (!hasAcceptedTerms(session.identity.traits)) {
		return (
			<div className="flex min-h-screen items-center justify-center p-6">
				<AcceptTerms />
			</div>
		);
	}
	if (!hasActiveTenant(session))
		redirect(withReturnTo("/onboarding", await currentReturnTo()));

	return <>{children}</>;
}
