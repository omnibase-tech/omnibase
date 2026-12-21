import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PricingTableClient } from "@/components/pricing-table-client";
import { FREE_PLAN_PRICE_ID, PRICING_PRODUCTS } from "@/lib/plans";

export default function PricingPage() {
	return (
		<div className="min-h-screen bg-background">
			<header className="border-b">
				<div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
					<Link href="/" className="font-semibold">
						SaaS Starter
					</Link>
					<div className="flex items-center gap-2">
						<Button asChild variant="ghost">
							<Link href="/auth/login">Sign in</Link>
						</Button>
						<Button asChild>
							<Link href="/auth/registration">Get started</Link>
						</Button>
					</div>
				</div>
			</header>

			<main className="mx-auto max-w-5xl px-4 py-16">
				<div className="mx-auto max-w-2xl text-center">
					<h1 className="text-4xl font-semibold tracking-tight">Simple pricing</h1>
					<p className="mt-3 text-muted-foreground">
						Start free, then upgrade when your team grows. Billing runs through
						the OmniBase Stripe proxy.
					</p>
				</div>

				<div className="mt-12">
					<PricingTableClient
						products={PRICING_PRODUCTS}
						freePriceId={FREE_PLAN_PRICE_ID}
						freeHref="/auth/registration"
					/>
				</div>
			</main>
		</div>
	);
}
