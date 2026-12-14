import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasActiveTenant, protectedRoute } from "@/lib/session";

export const metadata: Metadata = {
	title: "OmniBase Dashboard",
	description: "Manage your organization and projects",
};

interface ProjectLayoutProps {
	children: React.ReactNode;
}

export default async function ProjectGroupLayout({
	children,
}: ProjectLayoutProps) {
	const session = await protectedRoute("/auth/login");
	if (!hasActiveTenant(session)) redirect("/onboarding");

	return <>{children}</>;
}
