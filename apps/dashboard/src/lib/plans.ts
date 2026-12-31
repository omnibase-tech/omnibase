import { type ComputeRate, managedHostingRequest } from "./billing";
import formatPrice from "./currency";

export const LITE_PLAN_ID = "lite_tier";
const LITE_SIZE_ID = "postgres_lite";
const LITE_DISK_GB = 1;
const PAID_DISK_GB = 10;

export type Region = {
	id: string;
	name: string;
	country: string;
	continent: string;
};

export type SizeResources = {
	cpu: number;
	memory_mb: number;
	disk_gb: number;
	app_cpu: number;
	app_memory_mb: number;
	max_connections: number;
};

export type PlanSize = {
	id: string;
	name: string;
	description: string;
	included: boolean;
	rate?: ComputeRate | null;
	resources?: SizeResources | null;
};

export type Plan = {
	id: string;
	name: string;
	display_name: string;
	description: string;
	features_summary: string;
	postgres: PlanSize[];
	availability: { name: string }[];
	regions: Region[];
	rate: ComputeRate | null;
};

export type PlansResponse = {
	tiers: Plan[];
};

export type BranchDisk = {
	size_gb: number;
	max_gb: number;
	used_bytes: number | null;
	included_gb: number;
	largest_max_gb: number;
	extra_gb_month_cents: number;
};

export async function loadPlans(): Promise<PlansResponse> {
	const data = await managedHostingRequest<PlansResponse>("/projects/plans");
	return {
		...data,
		tiers: (data.tiers ?? []).map((tier) => ({
			...tier,
			postgres: tier.postgres ?? [],
			availability: tier.availability ?? [],
			regions: tier.regions ?? [],
		})),
	};
}

export function isPaidSize(sizeId: string | null | undefined): boolean {
	return Boolean(sizeId) && sizeId !== LITE_SIZE_ID;
}

export function isPaidPlan(planId: string | undefined): boolean {
	return planId !== undefined && planId !== LITE_PLAN_ID;
}

export function sizeRate(
	plan: Plan | null,
	size: PlanSize | undefined,
): ComputeRate | null {
	return size?.rate ?? plan?.rate ?? null;
}

export function planPriceLabel(plan: Plan): string | null {
	const prices = plan.postgres
		.map((size) => sizeRate(plan, size)?.monthly_cents)
		.filter((cents) => cents !== undefined);
	if (prices.length === 0) return null;
	const lowest = formatPrice(Math.min(...prices));
	return prices.length > 1 ? `From ${lowest} / month` : `${lowest} / month`;
}

export function sizeSummary(size: PlanSize): string {
	if (!size.resources) return size.description;
	return [
		size.description,
		`${size.resources.disk_gb} GB disk included`,
		`${size.resources.max_connections} connections`,
	].join(", ");
}

export function extraDiskCents(disk: BranchDisk, sizeGb: number): number {
	return Math.max(0, sizeGb - disk.included_gb) * disk.extra_gb_month_cents;
}

export function sizeCents(
	size: PlanSize | undefined,
	disk: BranchDisk | null,
): number | null {
	if (!size?.rate) return null;
	if (!disk) return size.rate.monthly_cents;
	const includedGb = isPaidSize(size.id) ? PAID_DISK_GB : LITE_DISK_GB;
	return (
		size.rate.monthly_cents +
		extraDiskCents({ ...disk, included_gb: includedGb }, disk.size_gb)
	);
}

export function diskMaxError(disk: BranchDisk, value: string): string | null {
	const gb = Number(value);
	if (!Number.isInteger(gb)) return "Enter a whole number of GB.";
	if (gb < disk.size_gb) {
		return `The disk is already ${disk.size_gb} GB and can't be made smaller.`;
	}
	if (gb > disk.largest_max_gb) {
		return `The largest maximum is ${disk.largest_max_gb} GB.`;
	}
	return null;
}
