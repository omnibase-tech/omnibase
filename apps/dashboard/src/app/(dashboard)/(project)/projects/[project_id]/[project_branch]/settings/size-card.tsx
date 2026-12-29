"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SizePicker } from "@/components/size-picker";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { managedHostingRequest } from "@/lib/billing";
import formatPrice from "@/lib/currency";
import {
	isPaidPlan,
	loadPlans,
	loadProjectSize,
	type Plan,
	type ProjectDisk,
} from "@/lib/plans";
import { DiskCard } from "./disk-card";

export function SizeCard({ projectId }: { projectId: string }) {
	const [plans, setPlans] = useState<Plan[]>([]);
	const [currentId, setCurrentId] = useState("");
	const [selectedId, setSelectedId] = useState("");
	const [disk, setDisk] = useState<ProjectDisk | null>(null);
	const [confirming, setConfirming] = useState(false);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		let active = true;
		async function load() {
			const size = await loadProjectSize(projectId);
			if (!size || !isPaidPlan(size.planId)) return;
			const [{ tiers }, projectDisk] = await Promise.all([
				loadPlans(),
				managedHostingRequest<ProjectDisk>(`/projects/${projectId}/disk`),
			]);
			if (!active) return;
			setPlans(tiers.filter((tier) => isPaidPlan(tier.id)));
			setCurrentId(size.sizeId);
			setSelectedId(size.sizeId);
			setDisk(projectDisk);
		}
		load().catch((error) => {
			if (active) {
				toast.error(
					error instanceof Error
						? error.message
						: "Failed to load the project size",
				);
			}
		});
		return () => {
			active = false;
		};
	}, [projectId]);

	const sizes = plans.flatMap((plan) => plan.postgres);
	const current = sizes.find((size) => size.id === currentId);
	const selected = sizes.find((size) => size.id === selectedId);
	const selectedPlan = plans.find((plan) =>
		plan.postgres.some((size) => size.id === selectedId),
	);

	const changeSize = async () => {
		if (!selected || !selectedPlan) return;
		setSaving(true);
		try {
			await managedHostingRequest(`/projects/${projectId}/size`, {
				method: "PUT",
				body: { plan_id: selectedPlan.id, postgres_id: selected.id },
			});
			setCurrentId(selected.id);
			setConfirming(false);
			toast.success(`Changing to ${selected.name}`);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to change the size",
			);
		} finally {
			setSaving(false);
		}
	};

	if (!current) return null;

	return (
		<>
			<Card>
				<CardHeader>
					<CardTitle>Size</CardTitle>
					<CardDescription>
						This project runs on {current.name}. Extra branches run on Shared.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<SizePicker
						idPrefix="size"
						sizes={sizes}
						value={selectedId}
						onChange={setSelectedId}
						currentId={currentId}
						showPrices
					/>
					<div className="flex justify-end">
						<Button
							onClick={() => setConfirming(true)}
							disabled={!selected || selectedId === currentId}
						>
							Change size
						</Button>
					</div>
				</CardContent>
			</Card>

			{disk && (
				<DiskCard projectId={projectId} disk={disk} onChange={setDisk} />
			)}

			<Dialog open={confirming} onOpenChange={setConfirming}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Change to {selected?.name}</DialogTitle>
						<DialogDescription>
							The price changes from{" "}
							{current.rate && formatPrice(current.rate.monthly_cents)} to{" "}
							<strong>
								{selected?.rate && formatPrice(selected.rate.monthly_cents)}
							</strong>{" "}
							a month. You pay by the hour, so {current.name} is billed until
							now. Your database will restart and be unavailable for a short
							time. Your data and disk stay as they are.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							onClick={() => setConfirming(false)}
							disabled={saving}
							variant="outline"
						>
							Cancel
						</Button>
						<Button onClick={changeSize} disabled={saving}>
							{saving && <Loader2 className="h-4 w-4 animate-spin" />}
							Change size
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
