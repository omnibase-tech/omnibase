import { SwitchActiveTenant } from "@omnibase/shadcn";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";
import { currentReturnTo, isUnauthorized, protectedRoute } from "@/lib/session";
import { logout, newWorkspace, switchWorkspace } from "./actions";

const navItems = [
	{ href: "/projects", label: "Projects" },
	{ href: "/members", label: "Members" },
	{ href: "/email", label: "Email" },
	{ href: "/billing", label: "Billing" },
	{ href: "/settings", label: "Settings" },
];

export default async function AppLayout({ children }: { children: ReactNode }) {
	await protectedRoute("/auth/login");

	const omnibase = await createClient();
	let tenants: Awaited<ReturnType<typeof omnibase.auth.listTenants>>["tenants"];
	try {
		tenants = (await omnibase.auth.listTenants()).tenants ?? [];
	} catch (error) {
		if (isUnauthorized(error)) {
			redirect(withReturnTo("/auth/login", await currentReturnTo()));
		}
		throw error;
	}

	const active = (tenants ?? []).find((item) => item.isActive);
	if (!active) {
		redirect(withReturnTo("/onboarding", await currentReturnTo()));
	}

	const activeTenants = (tenants ?? []).map((item) => item.tenant);

	return (
		<div className="min-h-screen bg-muted/30">
			<header className="border-b bg-background">
				<div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
					<Link href="/projects" className="font-semibold">
						SaaS Starter
					</Link>
					<SwitchActiveTenant
						tenants={activeTenants}
						currentTenantId={active.tenant.id}
						formAction={switchWorkspace}
						onCreateTenant={newWorkspace}
						createTenantLabel="Create workspace"
						placeholder="Switch workspace"
						className="w-fit border-none bg-transparent shadow-none hover:bg-accent gap-2"
					/>
					<nav className="flex items-center gap-1 text-sm">
						{navItems.map((item) => (
							<Link
								key={item.href}
								href={item.href}
								className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
							>
								{item.label}
							</Link>
						))}
					</nav>
					<form action={logout} className="ml-auto">
						<button
							type="submit"
							className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
						>
							Sign out
						</button>
					</form>
				</div>
			</header>
			<main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
		</div>
	);
}
