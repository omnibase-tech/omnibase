import { redirect } from "next/navigation";
import { openBillingPortal } from "@/app/billing-actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PricingTableClient } from "@/components/pricing-table-client";
import { getWorkspacePlan } from "@/lib/billing";
import { FREE_PLAN_PRICE_ID, PRICING_PRODUCTS, planLimitLabel } from "@/lib/plans";
import { createServerClient } from "@/lib/server";
import { getActiveWorkspace } from "@/lib/workspace";

export default async function BillingPage({
	searchParams,
}: {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const params = await searchParams;
	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");

	const plan = await getWorkspacePlan(workspace.id);
	const db = await createServerClient();
	const { count } = await db
		.from("projects")
		.select("id", { count: "exact", head: true });
	const projectCount = count ?? 0;

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
				<p className="text-sm text-muted-foreground">
					Manage your subscription and plan limits.
				</p>
			</div>

			{params.checkout === "success" && (
				<Alert variant="success">
					<AlertDescription>
						Checkout complete. Your plan will update as soon as Stripe confirms
						the subscription.
					</AlertDescription>
				</Alert>
			)}
			{params.checkout === "unavailable" && (
				<Alert variant="warning">
					<AlertDescription>
						Checkout isn&apos;t available right now. If this is your app, finish
						setting up its Stripe account in the{" "}
						<a href="https://dashboard.omnibase.tech" className="underline">
							Omnibase dashboard
						</a>
						.
					</AlertDescription>
				</Alert>
			)}
			{params.limit === "reached" && (
				<Alert variant="warning">
					<AlertDescription>
						You have reached your current plan&apos;s project limit. Upgrade to
						create more projects.
					</AlertDescription>
				</Alert>
			)}

			<Card>
				<CardHeader>
					<CardTitle>Current plan: {plan.name}</CardTitle>
					<CardDescription>
						{projectCount} of {planLimitLabel(plan)} used in {workspace.name}
					</CardDescription>
				</CardHeader>
				{plan.id === "pro" && (
					<CardContent>
						<form action={openBillingPortal}>
							<Button type="submit">Manage billing</Button>
						</form>
					</CardContent>
				)}
			</Card>

			<PricingTableClient
				products={PRICING_PRODUCTS}
				freePriceId={FREE_PLAN_PRICE_ID}
				freeHref="/billing"
			/>
		</div>
	);
}
