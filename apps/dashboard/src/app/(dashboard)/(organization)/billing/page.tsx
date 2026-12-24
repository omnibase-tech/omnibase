import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingClient } from "./billing-client";

export const metadata: Metadata = {
	title: "Billing | Omnibase",
	description: "Your plan, usage and estimated bill",
};

export default function BillingPage() {
	return (
		<Suspense fallback={null}>
			<BillingClient />
		</Suspense>
	);
}
