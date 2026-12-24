"use client";

import { Database, Globe, Loader2, Server, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
	type BillingOverview,
	type ComputeRate,
	FREE_PLAN_ID,
	formatHourlyRate,
	ManagedHostingError,
	managedHostingRequest,
} from "@/lib/billing";
import formatPrice from "@/lib/currency";
import { cn } from "@/lib/utils";
import { CheckboxCard } from "./ui/checkbox-card";
import { RadioChoiceCard } from "./ui/radio-choice-card";
import { RadioGroup } from "./ui/radio-group";

type Feature = {
	feature_name: string;
	value: string;
};

type Price = {
	id: string;
	amount: number;
	currency: string;
	interval: string;
};

type Region = {
	id: string;
	name: string;
	country: string;
	continent: string;
	vultr?: { active: boolean; orderable: boolean };
	contabo?: { active: boolean; orderable: boolean };
};

// Mirrors the Go `Postgres` struct.
type PlanOption = {
	id: string;
	name: string;
	description: string;
	included: boolean;
	prices: Price[];
};

type AvailabilityOption = {
	name: string;
	description: string;
	included: boolean;
	prices: Price[];
};

// Mirrors the Go `Tier` struct returned by /api/v1/projects/plans.
type Plan = {
	id: string;
	name: string;
	display_name: string;
	description: string;
	features: Feature[];
	features_summary: string;
	postgres: PlanOption[];
	availability: AvailabilityOption[];
	prices: Price[];
	provider: string;
	regions: Region[];
	rate: ComputeRate | null;
};

type PlansResponse = {
	tiers: Plan[];
	branch_rate: ComputeRate;
};

type FormData = {
	branch_name: string;
};

interface ProvisioningFormProps {
	mode: "project" | "branch";
	projectId?: string;
	projectName?: string;
}

function SummaryRow({
	label,
	value,
	muted = false,
}: {
	label: string;
	value: React.ReactNode;
	muted?: boolean;
}) {
	return (
		<div className="grid grid-cols-4">
			<span
				className={cn(
					"text-sm font-medium col-span-2",
					muted && "text-muted-foreground",
				)}
			>
				{label}
			</span>
			<span
				className={cn(
					"text-sm font-medium text-end col-span-2",
					muted && "text-muted-foreground",
				)}
			>
				{value}
			</span>
		</div>
	);
}

function RateLabel({ rate }: { rate: ComputeRate }) {
	return (
		<span className="text-sm">{formatPrice(rate.monthly_cents)} / month</span>
	);
}

interface OptionGroupProps {
	idPrefix: string;
	options: PlanOption[];
	value: string;
	onChange: (id: string) => void;
}

function OptionGroup({ idPrefix, options, value, onChange }: OptionGroupProps) {
	return (
		<RadioGroup
			value={value}
			onValueChange={onChange}
			className="flex flex-col gap-2"
		>
			{options.map((option) => (
				<RadioChoiceCard
					key={option.id}
					id={`${idPrefix}-${option.id}`}
					value={option.id}
					title={
						<div className="flex justify-between w-full">
							<span className="text-sm">{option.name}</span>
							{option.included && <span className="text-sm">Included</span>}
						</div>
					}
				>
					<div className="flex flex-col gap-1">
						<span className="text-xs text-muted-foreground">
							{option.description}
						</span>
					</div>
				</RadioChoiceCard>
			))}
		</RadioGroup>
	);
}

function defaultPostgres(plan: Plan): string {
	return (
		plan.postgres.find((o) => o.included)?.id ?? plan.postgres[0]?.id ?? ""
	);
}

export function ProvisioningForm({
	mode,
	projectId,
	projectName,
}: ProvisioningFormProps) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [loading, setLoading] = React.useState(true);
	const [submitting, setSubmitting] = React.useState(false);
	const [plans, setPlans] = React.useState<Plan[]>([]);
	const [branchRate, setBranchRate] = React.useState<ComputeRate | null>(null);
	const [billing, setBilling] = React.useState<BillingOverview | null>(null);
	const [planLimit, setPlanLimit] = React.useState<string | null>(null);

	const isBranchMode = mode === "branch";

	const [formData, setFormData] = React.useState<FormData>({
		branch_name: "",
	});

	const name = searchParams.get("name") ?? "";
	const tierId = searchParams.get("tier") ?? "";
	const regionId = searchParams.get("region") ?? "";
	const postgresId = searchParams.get("postgres") ?? "";
	const availabilitySelected = searchParams.get("availability") === "true";

	const setQuery = React.useCallback(
		(updates: Record<string, string | null>) => {
			const params = new URLSearchParams(window.location.search);
			for (const [key, value] of Object.entries(updates)) {
				if (value) params.set(key, value);
				else params.delete(key);
			}
			const query = params.toString();
			window.history.replaceState(
				null,
				"",
				query ? `${pathname}?${query}` : pathname,
			);
		},
		[pathname],
	);

	React.useEffect(() => {
		async function fetchPlans() {
			try {
				const data =
					await managedHostingRequest<PlansResponse>("/projects/plans");

				// Go serializes nil slices as null, so normalize them here.
				const tiers = (data.tiers ?? []).map((t) => ({
					...t,
					features: t.features ?? [],
					postgres: t.postgres ?? [],
					availability: t.availability ?? [],
					regions: t.regions ?? [],
				}));
				setPlans(tiers);
				setBranchRate(data.branch_rate);
			} catch (e) {
				toast.error(
					`Failed to load plans${e instanceof Error ? `: ${e.message}` : ""}`,
				);
			} finally {
				setLoading(false);
			}
		}
		fetchPlans();
	}, []);

	React.useEffect(() => {
		managedHostingRequest<BillingOverview>("/billing")
			.then(setBilling)
			.catch(() => setBilling(null));
	}, []);

	React.useEffect(() => {
		if (plans.length === 0) return;

		const plan = plans.find((p) => p.id === tierId) ?? plans[0];
		const updates: Record<string, string | null> = {};

		if (plan.id !== tierId) {
			updates.tier = plan.id;
		}

		const region = plan.regions.some((r) => r.id === regionId)
			? regionId
			: (plan.regions[0]?.id ?? "");
		if (region !== regionId) {
			updates.region = region || null;
		}

		const postgres = plan.postgres.some((o) => o.id === postgresId)
			? postgresId
			: defaultPostgres(plan);
		if (postgres !== postgresId) {
			updates.postgres = postgres || null;
		}

		if (Object.keys(updates).length > 0) {
			setQuery(updates);
		}
	}, [plans, tierId, regionId, postgresId, setQuery]);

	const selectedPlan = React.useMemo(
		() => plans.find((p) => p.id === tierId) ?? null,
		[plans, tierId],
	);

	const availableRegions = React.useMemo(
		() => selectedPlan?.regions ?? [],
		[selectedPlan],
	);

	const postgresOptions = selectedPlan?.postgres ?? [];

	const selectedPostgres = postgresOptions.find((o) => o.id === postgresId);

	const selectedRegion = availableRegions.find((r) => r.id === regionId);

	const onFreePlan = billing?.plan.id === FREE_PLAN_ID;
	const branchesLeft =
		billing && onFreePlan
			? Math.max(0, billing.plan.branch_limit - billing.branches_used)
			: null;
	const rate = isBranchMode ? branchRate : (selectedPlan?.rate ?? null);

	const selectPlan = (plan: Plan) => {
		const region = plan.regions.some((r) => r.id === regionId)
			? regionId
			: (plan.regions[0]?.id ?? "");
		setQuery({
			tier: plan.id,
			region: region || null,
			postgres: defaultPostgres(plan) || null,
			availability: null,
		});
	};

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!isBranchMode && !selectedPlan) return;
		setSubmitting(true);
		setPlanLimit(null);

		try {
			if (isBranchMode) {
				if (!projectId) throw new Error("Missing project id");
				await managedHostingRequest("/project_branches", {
					method: "POST",
					body: { project_id: projectId, branch_name: formData.branch_name },
				});
				toast.success("Branch creation initiated!");
				router.push(`/projects/${projectId}/${formData.branch_name}/dashboard`);
			} else {
				if (!selectedPlan) return;
				if (!name.trim()) {
					throw new Error("Project name is required");
				}

				const { project_id } = await managedHostingRequest<{
					project_id: string;
				}>("/projects", {
					method: "POST",
					body: {
						name,
						plan_id: selectedPlan.id,
						region: regionId,
						postgres_id: postgresId,
					},
				});
				router.push(`/projects/${project_id}/main/dashboard`);
			}
		} catch (error) {
			if (error instanceof ManagedHostingError && error.isPlanLimit) {
				setPlanLimit(error.message);
				return;
			}
			toast.error(error instanceof Error ? error.message : "Unknown error");
		} finally {
			setSubmitting(false);
		}
	}

	if (loading) {
		return (
			<div className="flex h-100 items-center justify-center">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	return (
		<form
			onSubmit={handleSubmit}
			className="grid grid-cols-1 md:grid-cols-3 gap-4"
		>
			<div className="col-span-2 space-y-8">
				<div className="space-y-2 ">
					<div className="flex items-center gap-2">
						<Globe className="h-5 w-5" />
						<h3 className="text-base font-medium">Details</h3>
					</div>

					<div className="grid gap-2 md:grid-cols-2">
						{isBranchMode ? (
							<div className="space-y-2">
								<Label htmlFor="branch_name">Branch Name</Label>
								<Input
									id="branch_name"
									placeholder="feature-branch"
									value={formData.branch_name}
									onChange={(e) =>
										setFormData({ ...formData, branch_name: e.target.value })
									}
									required
								/>
								<p className="text-xs text-muted-foreground">
									Parent project: {projectName}
								</p>
							</div>
						) : (
							<div className="space-y-2">
								<Label htmlFor="name">Project Name</Label>
								<Input
									id="name"
									placeholder="my-awesome-app"
									value={name}
									onChange={(e) => setQuery({ name: e.target.value || null })}
									required
								/>
							</div>
						)}
					</div>
				</div>

				{!isBranchMode && (
					<>
						<div className="space-y-4">
							<div className="flex items-center gap-2">
								<Server className="h-5 w-5" />
								<h3 className="text-base font-medium">Tier</h3>
							</div>
							<RadioGroup
								value={tierId}
								onValueChange={(planId) => {
									const plan = plans.find((p) => p.id === planId);
									if (plan) selectPlan(plan);
								}}
								className="grid grid-cols-1 md:grid-cols-2 gap-2"
							>
								{plans.map((plan) => (
									<RadioChoiceCard
										key={plan.id}
										id={`plan-${plan.id}`}
										value={plan.id}
										title={
											<div className="flex justify-between w-full">
												<span className="text-sm">{plan.display_name}</span>
												{plan.rate && !onFreePlan && (
													<RateLabel rate={plan.rate} />
												)}
											</div>
										}
									>
										<span className="text-xs text-muted-foreground mt-1">
											{plan.features_summary}
										</span>
									</RadioChoiceCard>
								))}
							</RadioGroup>
						</div>

						{/* REGION */}
						<div className="space-y-2">
							<div className="flex items-center gap-2">
								<Globe className="h-5 w-5" />
								<h3 className="text-base font-medium">Region</h3>
							</div>

							<RadioGroup
								value={regionId}
								onValueChange={(value) => setQuery({ region: value || null })}
								className="grid grid-cols-1 md:grid-cols-2 gap-2"
							>
								{availableRegions.map((region) => (
									<RadioChoiceCard
										key={region.id}
										id={region.id}
										title={region.name}
										description={region.country}
									/>
								))}
							</RadioGroup>
						</div>

						{/* POSTGRES */}
						{postgresOptions.length > 0 && (
							<div className="space-y-2">
								<div className="flex items-center gap-2">
									<Database className="h-5 w-5" />
									<h3 className="text-base font-medium">Postgres</h3>
								</div>

								<OptionGroup
									idPrefix="postgres"
									options={postgresOptions}
									value={postgresId}
									onChange={(id) => setQuery({ postgres: id || null })}
								/>
							</div>
						)}

						{/* AVAILABILITY */}
						{(selectedPlan?.availability?.length ?? 0) > 0 && (
							<div className="space-y-2">
								<div className="flex items-center gap-2">
									<ShieldCheck className="h-5 w-5" />
									<h3 className="text-base font-medium">Availability</h3>
								</div>

								<CheckboxCard
									size="md"
									id="availability-coming-soon"
									title={
										<div className="flex justify-between w-full">
											<span className="text-sm">High availability</span>
											<span className="text-xs text-muted-foreground">
												Coming soon
											</span>
										</div>
									}
									description="Managed failover and automatic recovery are not available yet."
									checked={availabilitySelected}
									disabled
								/>
							</div>
						)}
					</>
				)}
			</div>
			{/* Summary */}
			<div className="md:sticky md:top-4 md:self-start">
				<Card>
					<CardHeader>
						<CardTitle>
							<div className="grid grid-cols-4">
								<span className="text-sm font-medium col-span-2">Summary</span>
							</div>
						</CardTitle>
					</CardHeader>
					<CardContent className="gap-4 flex flex-col">
						<Separator />

						<div className="flex flex-col gap-2">
							<SummaryRow label="Plan" value={billing?.plan.name ?? "-"} />
							{!isBranchMode && (
								<>
									<SummaryRow
										label="Tier"
										value={selectedPlan?.display_name ?? "-"}
									/>
									<SummaryRow
										label="Region"
										value={
											selectedRegion
												? `${selectedRegion.name}, ${selectedRegion.country}`
												: "-"
										}
									/>
									{postgresOptions.length > 0 && (
										<SummaryRow
											label="Postgres"
											value={selectedPostgres?.name ?? "-"}
										/>
									)}
								</>
							)}
							{branchesLeft !== null && (
								<SummaryRow
									label="Free branches left"
									value={`${branchesLeft} of ${billing?.plan.branch_limit}`}
								/>
							)}
						</div>
						<Separator />

						<div className="flex items-start justify-between">
							<span className="text-sm">Cost</span>
							{onFreePlan ? (
								<span className="text-sm font-medium">Free</span>
							) : (
								<div className="flex flex-col items-end">
									<span className="text-sm font-medium">
										{rate
											? `${formatHourlyRate(rate.hourly_cents)} / hour`
											: "-"}
									</span>
									{rate && (
										<span className="text-xs text-muted-foreground">
											{formatPrice(rate.monthly_cents)} / month at most
										</span>
									)}
								</div>
							)}
						</div>
						{(planLimit || branchesLeft === 0) && (
							<Alert>
								<AlertTitle>Upgrade to continue</AlertTitle>
								<AlertDescription>
									{planLimit ??
										`The Free plan includes ${billing?.plan.branch_limit} branches in total, and you are using all of them.`}{" "}
									<Link href="/billing">Go to billing</Link>
								</AlertDescription>
							</Alert>
						)}
						<div className="flex">
							<Button
								type="submit"
								disabled={
									submitting ||
									(!isBranchMode && (!tierId || !postgresId || !regionId))
								}
								size="lg"
								className="w-full"
							>
								{submitting && (
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								)}
								{isBranchMode ? "Create Branch" : "Create Project"}
							</Button>
						</div>
					</CardContent>
				</Card>
			</div>
		</form>
	);
}
