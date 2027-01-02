import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { billSections, formatBillAmount } from "@/lib/bill-sections";
import type { BillingItem } from "@/lib/billing";

export function BillSoFar({
	items,
	amount,
}: {
	items: BillingItem[];
	amount: number;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Bill so far</CardTitle>
				<CardDescription>
					An estimate for this period, before tax.
				</CardDescription>
			</CardHeader>
			{items.length > 0 && (
				<CardContent className="divide-y">
					{billSections(items).map((section) => (
						<section key={section.key} className="py-4 first:pt-0 last:pb-0">
							<div className="flex justify-between gap-4 text-sm font-medium">
								<h3 className="min-w-0 wrap-anywhere">{section.title}</h3>
								<span className="shrink-0 tabular-nums">
									{formatBillAmount(section.amount)}
								</span>
							</div>
							<ul className="mt-2 space-y-1.5 text-muted-foreground">
								{section.lines.map((line) => (
									<li key={line.key} className="flex flex-wrap gap-x-3">
										<span className="min-w-0 flex-1 basis-24 wrap-anywhere">
											{line.label}
										</span>
										<span className="ml-auto flex gap-3 text-right tabular-nums">
											<span>{line.quantity}</span>
											<span className="min-w-14 text-foreground">
												{formatBillAmount(line.amount)}
											</span>
										</span>
									</li>
								))}
							</ul>
						</section>
					))}
				</CardContent>
			)}
			<CardFooter className="justify-between gap-4 rounded-none text-sm font-medium">
				<span>Total</span>
				<span className="tabular-nums">{formatBillAmount(amount)}</span>
			</CardFooter>
		</Card>
	);
}
