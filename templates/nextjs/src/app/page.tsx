import Link from "next/link";
import { Button } from "@/components/ui/button";

const features = [
	{
		title: "Authentication",
		description:
			"Password, email code, and OIDC sign-in backed by the OmniBase auth flows.",
	},
	{
		title: "Workspaces",
		description:
			"Create workspaces, switch between them, and invite teammates with roles.",
	},
	{
		title: "Projects database",
		description:
			"Prisma schema, RLS policies, and PostgREST queries scoped to the active workspace.",
	},
	{
		title: "Uploads",
		description:
			"Presigned storage uploads under the tenant prefix with per-object permissions.",
	},
	{
		title: "Billing",
		description:
			"Pricing page, per-seat checkout through the Stripe proxy, and the customer portal.",
	},
	{
		title: "Email",
		description:
			"Welcome and invite emails rendered from templates in omnibase/email/.",
	},
];

export default function HomePage() {
	return (
		<div className="min-h-screen bg-background">
			<header className="border-b">
				<div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
					<Link href="/" className="font-semibold">
						SaaS Starter
					</Link>
					<nav className="flex items-center gap-2">
						<Button asChild variant="ghost">
							<Link href="/pricing">Pricing</Link>
						</Button>
						<Button asChild variant="ghost">
							<Link href="/auth/login">Sign in</Link>
						</Button>
						<Button asChild>
							<Link href="/auth/registration">Get started</Link>
						</Button>
					</nav>
				</div>
			</header>

			<main>
				<section className="mx-auto max-w-4xl px-4 py-24 text-center">
					<h1 className="text-5xl font-semibold tracking-tight">
						Ship your B2B SaaS faster
					</h1>
					<p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
						A Next.js starter with auth, workspaces, billing, uploads, email,
						and a database-backed projects example already wired up.
					</p>
					<div className="mt-8 flex justify-center gap-3">
						<Button asChild size="lg">
							<Link href="/auth/registration">Start building</Link>
						</Button>
						<Button asChild size="lg" variant="outline">
							<Link href="/pricing">See pricing</Link>
						</Button>
					</div>
				</section>

				<section className="border-t bg-muted/30">
					<div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 md:grid-cols-3">
						{features.map((feature) => (
							<div key={feature.title} className="rounded-lg border bg-background p-6">
								<h2 className="font-semibold">{feature.title}</h2>
								<p className="mt-2 text-sm text-muted-foreground">
									{feature.description}
								</p>
							</div>
						))}
					</div>
				</section>
			</main>

			<footer className="border-t py-8 text-center text-sm text-muted-foreground">
				Built on OmniBase
			</footer>
		</div>
	);
}
