import { Check } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";

const plans = [
	{
		name: "Self-Hosted",
		price: "Free",
		period: "forever",
		description:
			"Run Omnibase on your own infrastructure. Full feature parity, no limitations.",
		features: [
			"All features included",
			"Your infrastructure, your data",
			"Community support",
			"No usage limits",
		],
		cta: "Self-Hosting Guide",
		ctaHref: "https://docs.omnibase.tech/self-hosting",
		variant: "outline" as const,
	},
	{
		name: "Free",
		price: "$0",
		period: "no card needed",
		description:
			"Managed hosting for trying things out. Usage stops at the limit, so you never get a bill.",
		features: [
			"2 branches: two projects, or one with a second branch",
			"50k worker requests and 1 GB of storage a month",
			"100 emails a month",
			"Community support on Discord",
		],
		cta: "Get Started Free",
		ctaHref: process.env.NEXT_PUBLIC_DASHBOARD_URL || "",
		variant: "default" as const,
		popular: true,
	},
	{
		name: "Pay as you go",
		price: "$0",
		period: "/month, plus usage",
		description:
			"No monthly fee. Branches are billed by the hour, so you only pay for what you run.",
		features: [
			"Every branch $0.0223 an hour, $15 a month at most",
			"Each project comes with a main branch, and extra branches cost the same",
			"250k worker requests, 5 GB of storage and 1,000 emails included each month",
			"Email support within 2 business days",
		],
		cta: "Get Started",
		ctaHref: process.env.NEXT_PUBLIC_DASHBOARD_URL || "",
		variant: "outline" as const,
	},
];

export function PricingSection() {
	return (
		<section className="py-20">
			<div className="container mx-auto max-w-6xl px-4">
				<div className="text-center">
					<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
						Simple, transparent pricing
					</h2>
					<p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
						Start free. Scale when you&apos;re ready. No surprises.
					</p>
				</div>

				<div className="mt-12 grid gap-6 md:grid-cols-3">
					{plans.map((plan) => (
						<Card
							key={plan.name}
							className={`relative flex flex-col hover:shadow-xl duration-200 ${
								plan.popular ? "border-primary shadow-lg" : ""
							}`}
						>
							{plan.popular && (
								<div className="absolute -top-3 left-1/2 -translate-x-1/2">
									<span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
										Most Popular
									</span>
								</div>
							)}
							<CardHeader>
								<CardTitle>{plan.name}</CardTitle>
								<div className="mt-4">
									<span className="text-4xl font-bold">{plan.price}</span>
									<span className="text-muted-foreground ml-1">
										{plan.period}
									</span>
								</div>
								<CardDescription className="mt-2">
									{plan.description}
								</CardDescription>
							</CardHeader>
							<CardContent className="flex-1">
								<ul className="space-y-3">
									{plan.features.map((feature) => (
										<li key={feature} className="flex items-start gap-3">
											<Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
											<span className="text-sm text-muted-foreground">
												{feature}
											</span>
										</li>
									))}
								</ul>
							</CardContent>
							<CardFooter>
								<Button variant={plan.variant} className="w-full" asChild>
									<Link
										href={plan.ctaHref}
										{...(plan.ctaHref.startsWith("http")
											? { target: "_blank", rel: "noopener noreferrer" }
											: {})}
									>
										{plan.cta}
									</Link>
								</Button>
							</CardFooter>
						</Card>
					))}
				</div>
			</div>
		</section>
	);
}
