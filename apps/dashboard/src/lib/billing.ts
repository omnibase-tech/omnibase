export type Allowance = {
	worker_requests: number;
	worker_cpu_ms: number;
	r2_storage_gb: number;
	r2_writes: number;
	r2_reads: number;
	emails: number;
};

export type TenantPlan = {
	id: string;
	name: string;
	branch_limit: number;
	email_cap: number;
	allowance: Allowance;
};

export type ComputeRate = {
	price_id: string;
	hourly_cents: number;
	monthly_cents: number;
};

export type BillingUsage = {
	worker_requests: number;
	worker_cpu_ms: number;
	r2_storage_gb_month: number;
	r2_writes: number;
	r2_reads: number;
	emails: number;
	allowance_months: number;
};

export type BillingItem = {
	key: string;
	description: string;
	quantity: number;
	amount_micro_usd: number;
};

export type BillingOverview = {
	plan: TenantPlan;
	status: "active" | "canceling" | "grace";
	subscribed: boolean;
	grace_reason: "payment_failed" | "over_free_limit" | null;
	delete_after: string | null;
	branches_used: number;
	workers_blocked: boolean;
	storage_state: "open" | "read_only" | "closed";
	plans: TenantPlan[];
	estimate: {
		period_start: string;
		period_end: string;
		usage: BillingUsage;
		items: BillingItem[];
		amount_micro_usd: number;
	} | null;
};

export function paymentFailedMessage(
	overview: Pick<BillingOverview, "subscribed" | "plan">,
	deleteOn: string | null,
): string {
	const pay = `Pay your open invoice to keep your projects. If it is not paid by ${deleteOn}, every project in this organization will be deleted.`;
	if (overview.subscribed || overview.plan.id !== PAYG_PLAN_ID) return pay;
	return `${pay} Your subscription has ended, so paying moves you to the Free plan. If you have too many branches for Free, you get 14 more days to delete some or restart pay as you go.`;
}

export function canMoveToFree(
	overview: Pick<BillingOverview, "subscribed" | "plan" | "status">,
): boolean {
	return (
		overview.plan.id === PAYG_PLAN_ID &&
		(overview.status === "active" ||
			(overview.status === "grace" && !overview.subscribed))
	);
}

export type UsageRow = {
	label: string;
	used: number;
	included: number;
	unit?: string;
};

export const FREE_PLAN_ID = "free";
export const PAYG_PLAN_ID = "payg";

const PLAN_LIMIT_CODES = new Set([
	"branch_limit_reached",
	"free_tenant_taken",
	"billing_inactive",
	"paid_plan_required",
]);

export class ManagedHostingError extends Error {
	constructor(
		message: string,
		readonly code?: string,
	) {
		super(message);
		this.name = "ManagedHostingError";
	}

	get isPlanLimit(): boolean {
		return this.code !== undefined && PLAN_LIMIT_CODES.has(this.code);
	}
}

export async function managedHostingRequest<T>(
	path: string,
	init: { method?: "GET" | "POST" | "PUT"; body?: unknown } = {},
): Promise<T> {
	const baseUrl = process.env.NEXT_PUBLIC_MANAGED_HOSTING_API_URL;
	if (!baseUrl) {
		throw new Error("Must set NEXT_PUBLIC_MANAGED_HOSTING_API_URL");
	}
	const response = await fetch(`${baseUrl}/api/v1${path}`, {
		method: init.method ?? "GET",
		headers:
			init.body === undefined
				? undefined
				: { "Content-Type": "application/json" },
		body: init.body === undefined ? undefined : JSON.stringify(init.body),
		credentials: "include",
	});
	const data = await response.json().catch(() => ({}));
	if (!response.ok) {
		throw new ManagedHostingError(
			data.error || data.message || "Request failed",
			data.code,
		);
	}
	return data as T;
}

export function formatHourlyRate(cents: number): string {
	return `$${(cents / 100).toFixed(4)}`;
}

export function formatMicroUsd(amount: number): string {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
	}).format(amount / 1_000_000);
}

export function usageRows(
	usage: BillingUsage,
	allowance: Allowance,
): UsageRow[] {
	const months = Math.max(1, usage.allowance_months);
	return [
		{
			label: "Worker requests",
			used: usage.worker_requests,
			included: allowance.worker_requests * months,
		},
		{
			label: "Worker CPU time",
			used: usage.worker_cpu_ms,
			included: allowance.worker_cpu_ms * months,
			unit: "ms",
		},
		{
			label: "Storage",
			used: usage.r2_storage_gb_month,
			included: allowance.r2_storage_gb * months,
			unit: "GB-month",
		},
		{
			label: "Storage writes",
			used: usage.r2_writes,
			included: allowance.r2_writes * months,
		},
		{
			label: "Storage reads",
			used: usage.r2_reads,
			included: allowance.r2_reads * months,
		},
		{
			label: "Emails",
			used: usage.emails,
			included: allowance.emails * months,
		},
	];
}
