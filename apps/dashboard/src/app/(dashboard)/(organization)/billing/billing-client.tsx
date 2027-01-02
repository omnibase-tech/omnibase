"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	type BillingOverview,
	formatMicroUsd,
	managedHostingRequest,
	PAYG_PLAN_ID,
	paymentFailedMessage,
	usageRows,
} from "@/lib/billing";

const ACTIVATION_POLL_MS = 2_000;
const ACTIVATION_ATTEMPTS = 15;

type Redirect = { redirect_url: string };

function formatDay(value: string): string {
	return new Date(value).toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

function formatAmount(value: number): string {
	return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function billingUrl(query = ""): string {
	return `${window.location.origin}/billing${query}`;
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : "Something went wrong";
}

function StatusAlerts({ overview }: { overview: BillingOverview }) {
	const deleteOn = overview.delete_after && formatDay(overview.delete_after);
	return (
		<>
			{overview.status === "grace" && (
				<Alert variant="destructive">
					<AlertTriangle />
					<AlertTitle>
						{overview.grace_reason === "payment_failed"
							? "Your last payment failed"
							: "Your pay as you go plan has ended"}
					</AlertTitle>
					<AlertDescription>
						{overview.grace_reason === "payment_failed"
							? paymentFailedMessage(overview, deleteOn)
							: `Restart pay as you go by ${deleteOn} to keep your projects. After that, every project in this organization will be deleted.`}
					</AlertDescription>
				</Alert>
			)}
			{overview.workers_blocked && (
				<Alert variant="destructive">
					<AlertTriangle />
					<AlertTitle>Workers are paused</AlertTitle>
					<AlertDescription>
						You have used this month&apos;s free worker usage. Workers start
						again next month, or within a few minutes of upgrading.
					</AlertDescription>
				</Alert>
			)}
			{overview.storage_state !== "open" && (
				<Alert variant="destructive">
					<AlertTriangle />
					<AlertTitle>
						{overview.storage_state === "read_only"
							? "Storage is read-only"
							: "Storage is paused"}
					</AlertTitle>
					<AlertDescription>
						You have reached the Free plan&apos;s storage limits. Upgrade to
						lift them.
					</AlertDescription>
				</Alert>
			)}
		</>
	);
}

export function BillingClient() {
	const searchParams = useSearchParams();
	const returnedFromCheckout = searchParams.get("checkout") === "success";
	const [overview, setOverview] = useState<BillingOverview | null>(null);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [activationSlow, setActivationSlow] = useState(false);

	const load = useCallback(async () => {
		try {
			const next = await managedHostingRequest<BillingOverview>("/billing");
			setOverview(next);
			setLoadError(null);
			return next;
		} catch (error) {
			setLoadError(errorMessage(error));
			return null;
		}
	}, []);

	useEffect(() => {
		let stopped = false;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const run = async (attempt: number) => {
			const current = await load();
			if (stopped || !returnedFromCheckout) return;
			if (current?.subscribed) return;
			if (attempt >= ACTIVATION_ATTEMPTS) {
				setActivationSlow(true);
				return;
			}
			timer = setTimeout(() => run(attempt + 1), ACTIVATION_POLL_MS);
		};
		run(1);
		return () => {
			stopped = true;
			clearTimeout(timer);
		};
	}, [load, returnedFromCheckout]);

	const act = async (action: () => Promise<void>) => {
		setBusy(true);
		try {
			await action();
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy(false);
		}
	};

	const upgrade = () =>
		act(async () => {
			const { redirect_url } = await managedHostingRequest<Redirect>(
				"/billing/checkout",
				{
					method: "POST",
					body: {
						success_url: billingUrl("?checkout=success"),
						cancel_url: billingUrl(),
					},
				},
			);
			window.location.assign(redirect_url);
		});

	const openPortal = () =>
		act(async () => {
			const { redirect_url } = await managedHostingRequest<Redirect>(
				"/billing/portal",
				{ method: "POST", body: { return_url: billingUrl() } },
			);
			window.location.assign(redirect_url);
		});

	if (!overview) {
		return (
			<div className="flex h-100 flex-col items-center justify-center gap-4">
				{loadError ? (
					<>
						<p className="text-sm text-muted-foreground">{loadError}</p>
						<Button variant="outline" onClick={load}>
							Try again
						</Button>
					</>
				) : (
					<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
				)}
			</div>
		);
	}

	const { plan, estimate, status } = overview;
	const onPayg = plan.id === PAYG_PLAN_ID;
	const inGrace = status === "grace";
	const activating = returnedFromCheckout && !overview.subscribed;
	const canUpgrade = !overview.subscribed && !activating;

	return (
		<div className="container mx-auto max-w-5xl space-y-6 px-4 py-10">
			<div>
				<h1 className="text-xl font-bold tracking-tight">Billing</h1>
				<p className="text-muted-foreground">
					One plan covers every project in this organization.
				</p>
			</div>

			{activating && activationSlow && (
				<Alert>
					<AlertTitle>This is taking longer than usual</AlertTitle>
					<AlertDescription>
						<p>
							Your checkout went through, but the plan is not active yet. You do
							not need to check out again.
						</p>
						<Button variant="outline" size="sm" onClick={load}>
							Check again
						</Button>
					</AlertDescription>
				</Alert>
			)}
			{activating && !activationSlow && (
				<Alert>
					<Loader2 className="animate-spin" />
					<AlertTitle>Activating pay as you go</AlertTitle>
					<AlertDescription>This usually takes a few seconds.</AlertDescription>
				</Alert>
			)}
			<StatusAlerts overview={overview} />

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						{plan.name}
						<Badge variant="secondary">Current plan</Badge>
					</CardTitle>
					<CardDescription>
						{onPayg
							? "No monthly fee. Projects and branches are billed by the hour, plus any usage above the included amounts."
							: `$0. Includes ${plan.branch_limit} ${plan.branch_limit === 1 ? "branch" : "branches"}.`}
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-wrap items-center justify-between gap-4">
					<p className="text-sm">
						{overview.branches_used}
						{plan.branch_limit > 0 ? ` of ${plan.branch_limit}` : ""} branches
						in use
					</p>
					<div className="flex flex-wrap gap-2">
						{(onPayg || inGrace) && (
							<Button variant="outline" disabled={busy} onClick={openPortal}>
								Invoices and card
							</Button>
						)}
						{canUpgrade && (
							<Button disabled={busy} onClick={upgrade}>
								{inGrace ? "Restart pay as you go" : "Upgrade to pay as you go"}
							</Button>
						)}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Usage</CardTitle>
					<CardDescription>
						{estimate
							? `Since ${formatDay(estimate.period_start)}, across all projects. Storage figures can be a day behind.`
							: "Usage is unavailable right now. Try again in a few minutes."}
					</CardDescription>
				</CardHeader>
				{estimate && (
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead />
									<TableHead className="text-right">Used</TableHead>
									<TableHead className="text-right">Included</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{usageRows(estimate.usage, plan.allowance).map((row) => (
									<TableRow key={row.label}>
										<TableCell>{row.label}</TableCell>
										<TableCell className="text-right">
											{formatAmount(row.used)} {row.unit}
										</TableCell>
										<TableCell className="text-right text-muted-foreground">
											{formatAmount(row.included)} {row.unit}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				)}
			</Card>

			{onPayg && estimate && (
				<Card>
					<CardHeader>
						<CardTitle>Bill so far</CardTitle>
						<CardDescription>
							An estimate for this period, before tax.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Table>
							<TableBody>
								{estimate.items.map((item) => (
									<TableRow key={item.key}>
										<TableCell>{item.description}</TableCell>
										<TableCell className="text-right">
											{formatMicroUsd(item.amount_micro_usd)}
										</TableCell>
									</TableRow>
								))}
								<TableRow>
									<TableCell className="font-medium">Total</TableCell>
									<TableCell className="text-right font-medium">
										{formatMicroUsd(estimate.amount_micro_usd)}
									</TableCell>
								</TableRow>
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
