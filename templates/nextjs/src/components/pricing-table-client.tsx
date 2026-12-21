"use client";

import type { Product } from "@omnibase/sdk";
import { PricingTable } from "@omnibase/shadcn";
import { useState, useTransition } from "react";
import { startCheckoutForPrice } from "@/app/billing-actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PricingTableClient({
	products,
	freePriceId,
	freeHref = "/auth/registration",
}: {
	products: Product[];
	freePriceId: string;
	freeHref?: string;
}) {
	const [seats, setSeats] = useState(1);
	const [pending, startTransition] = useTransition();

	const handleSelect = (priceId: string) => {
		if (priceId === freePriceId) {
			window.location.assign(freeHref);
			return;
		}
		startTransition(async () => {
			await startCheckoutForPrice(priceId, seats);
		});
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-center gap-3">
				<Label htmlFor="seats">Seats</Label>
				<Input
					id="seats"
					type="number"
					min={1}
					max={500}
					value={seats}
					onChange={(event) =>
						setSeats(Math.max(1, Number(event.target.value) || 1))
					}
					disabled={pending}
					className="w-20 text-right"
				/>
			</div>
			<PricingTable
				products={products}
				onPriceSelect={(priceId) => handleSelect(priceId)}
			/>
		</div>
	);
}
