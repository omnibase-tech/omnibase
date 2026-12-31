import { redirect } from "next/navigation";
import { PLANS, planById, type Plan } from "@/lib/plans";
import { protectedRoute } from "@/lib/session";
import { apiBaseUrl } from "@/lib/server";
import { getActiveWorkspace } from "@/lib/workspace";

function serviceKey(): string {
	const key = process.env.OMNIBASE_SERVICE_KEY;
	if (!key) {
		throw new Error("OMNIBASE_SERVICE_KEY is required for billing requests");
	}
	return key;
}

function appUrl(): string {
	return (
		process.env.NEXT_PUBLIC_WEBSITE_URL ??
		process.env.WEBSITE_URL ??
		"http://localhost:3000"
	).replace(/\/+$/, "");
}

export async function getWorkspacePlan(tenantId: string): Promise<Plan> {
	try {
		const response = await fetch(
			`${apiBaseUrl()}/stripe/v1/subscriptions?customer=${encodeURIComponent(tenantId)}&status=active`,
			{
				headers: { "X-Service-Key": serviceKey() },
				cache: "no-store",
			},
		);
		if (!response.ok) return planById("free");
		const body = (await response.json()) as { data?: unknown[] };
		return planById((body.data ?? []).length > 0 ? "pro" : "free");
	} catch {
		return planById("free");
	}
}

export async function createCheckoutSession(
	priceId: string,
	seats = 1,
): Promise<never> {
	await protectedRoute("/auth/login", "/pricing");
	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");
	if (!PLANS.some((plan) => plan.priceId === priceId)) {
		throw new Error(`Unknown plan price: ${priceId}`);
	}
	const quantity = Number.isInteger(seats) && seats > 0 ? seats : 1;

	const params = new URLSearchParams({
		customer: workspace.id,
		mode: "subscription",
		"line_items[0][price]": priceId,
		"line_items[0][quantity]": String(quantity),
		success_url: `${appUrl()}/billing?checkout=success`,
		cancel_url: `${appUrl()}/pricing`,
	});

	const response = await fetch(`${apiBaseUrl()}/stripe/v1/checkout/sessions`, {
		method: "POST",
		headers: {
			"Content-Type": "application/x-www-form-urlencoded",
			"X-Service-Key": serviceKey(),
		},
		body: params,
	});

	if (!response.ok) {
		console.error("Checkout failed", response.status, await response.text());
		redirect("/billing?checkout=unavailable");
	}

	const session = (await response.json()) as { url?: string };
	if (!session.url) throw new Error("Stripe did not return a checkout URL");
	redirect(session.url);
}

export async function createPortalSession(): Promise<never> {
	await protectedRoute("/auth/login", "/billing");
	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");

	const params = new URLSearchParams({
		customer: workspace.id,
		return_url: `${appUrl()}/billing`,
	});

	const response = await fetch(
		`${apiBaseUrl()}/stripe/v1/billing_portal/sessions`,
		{
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
				"X-Service-Key": serviceKey(),
			},
			body: params,
		},
	);

	if (!response.ok) {
		throw new Error(`Failed to open billing portal (${response.status})`);
	}

	const session = (await response.json()) as { url?: string };
	if (!session.url) throw new Error("Stripe did not return a portal URL");
	redirect(session.url);
}

export function proPriceId(): string {
	return PLANS.find((plan) => plan.id === "pro")?.priceId ?? "pro_monthly";
}
