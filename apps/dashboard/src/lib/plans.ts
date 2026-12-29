import { type ComputeRate, managedHostingRequest } from "./billing";
import formatPrice from "./currency";

export const SHARED_PLAN_ID = "shared_tier";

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
	branch_rate: ComputeRate;
};

export type ProjectDisk = {
	size_gb: number;
	max_gb: number;
	used_bytes: number | null;
	included_gb: number;
	largest_max_gb: number;
	extra_gb_month_cents: number;
};

type ProjectSummary = {
	id: string;
	plan_id?: string | null;
	postgres_id?: string | null;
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

export async function loadProjectSize(
	projectId: string,
): Promise<{ planId: string; sizeId: string } | null> {
	const projects = await managedHostingRequest<ProjectSummary[]>("/projects");
	const project = projects.find((p) => p.id === projectId);
	if (!project?.plan_id || !project.postgres_id) return null;
	return { planId: project.plan_id, sizeId: project.postgres_id };
}

export function isPaidPlan(planId: string | undefined): boolean {
	return planId !== undefined && planId !== SHARED_PLAN_ID;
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

export function extraDiskCents(disk: ProjectDisk, sizeGb: number): number {
	return Math.max(0, sizeGb - disk.included_gb) * disk.extra_gb_month_cents;
}

export function diskMaxError(disk: ProjectDisk, value: string): string | null {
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
