import type { Product } from "@omnibase/sdk";

export type PlanId = "free" | "pro";

export const FREE_PLAN_PRICE_ID = "free_monthly";

export interface Plan {
	id: PlanId;
	name: string;
	description: string;
	price: number;
	priceId: string | null;
	projectLimit: number;
	features: string[];
}

export const PLANS: Plan[] = [
	{
		id: "free",
		name: "Free",
		description: "For getting started",
		price: 0,
		priceId: null,
		projectLimit: 3,
		features: ["3 projects", "1 workspace", "Community support"],
	},
	{
		id: "pro",
		name: "Pro",
		description: "For growing teams",
		price: 29,
		priceId: "pro_monthly",
		projectLimit: 50,
		features: [
			"50 projects",
			"Unlimited team members",
			"Priority support",
			"Advanced analytics",
		],
	},
];

export const PRICING_PRODUCTS: Product[] = PLANS.map((plan, index) => ({
	id: plan.id,
	name: plan.name,
	description: plan.description,
	prices: [
		{
			id: plan.priceId ?? FREE_PLAN_PRICE_ID,
			amount: plan.price * 100,
			currency: "usd",
			interval: "month",
			intervalCount: 1,
			ui: {
				displayName: plan.name,
				billingPeriod: "per month",
			},
		},
	],
	ui: {
		displayName: plan.name,
		tagline: plan.description,
		features: plan.features,
		highlighted: plan.id === "pro",
		sortOrder: index,
		ctaText: plan.priceId ? `Upgrade to ${plan.name}` : "Start free",
	},
}));

export function planById(id: PlanId): Plan {
	return PLANS.find((plan) => plan.id === id) ?? PLANS[0];
}

export function planLimitLabel(plan: Plan): string {
	return `${plan.projectLimit} project${plan.projectLimit === 1 ? "" : "s"}`;
}
