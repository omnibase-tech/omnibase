"use server";

import { createCheckoutSession, createPortalSession } from "@/lib/billing";

export async function startCheckoutForPrice(
	priceId: string,
	seats: number,
): Promise<void> {
	await createCheckoutSession(priceId, seats);
}

export async function openBillingPortal(): Promise<void> {
	await createPortalSession();
}
