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
	type BranchDisk,
	isPaidSize,
	loadPlans,
	type Plan,
	type PlanSize,
	sizeCents,
} from "@/lib/plans";
import { DiskCard } from "./disk-card";

const MOVE_CHECK_MS = 5000;

type BranchSize = {
	postgres_id: string | null;
	moving_to_postgres_id?: string | null;
};

function loadDisk(branchId: string, sizeId: string) {
	const disk = managedHostingRequest<BranchDisk>(
		`/project_branches/${branchId}/disk`,
	);
	return isPaidSize(sizeId) ? disk : disk.catch(() => null);
}

interface SizeCardProps {
	branchId: string;
	sizeId?: string | null;
}

export function SizeCard({ branchId, sizeId }: SizeCardProps) {
	const [plans, setPlans] = useState<Plan[]>([]);
	const [currentId, setCurrentId] = useState("");
	const [selectedId, setSelectedId] = useState("");
	const [movingToId, setMovingToId] = useState<string | null>(null);
	const [disk, setDisk] = useState<BranchDisk | null>(null);
	const [confirming, setConfirming] = useState(false);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		let active = true;
		async function load() {
			if (!sizeId) return;
			const [{ tiers }, branch, branchDisk] = await Promise.all([
				loadPlans(),
				managedHostingRequest<BranchSize>(`/project_branches/${branchId}`),
				loadDisk(branchId, sizeId),
			]);
			if (!active) return;
			setPlans(tiers);
			setCurrentId(sizeId);
			setSelectedId(sizeId);
			setMovingToId(branch.moving_to_postgres_id ?? null);
			setDisk(branchDisk);
		}
		load().catch((error) => {
			if (active) {
				toast.error(
					error instanceof Error
						? error.message
						: "Failed to load the branch size",
				);
			}
		});
		return () => {
			active = false;
		};
	}, [branchId, sizeId]);

	useEffect(() => {
		if (!movingToId) return;
		const timer = setInterval(async () => {
			try {
				const branch = await managedHostingRequest<BranchSize>(
					`/project_branches/${branchId}`,
				);
				if (branch.postgres_id === movingToId) {
					setDisk(await loadDisk(branchId, movingToId));
					setCurrentId(movingToId);
					setSelectedId(movingToId);
					setMovingToId(null);
					toast.success("The branch has moved to its new size");
				} else if (!branch.moving_to_postgres_id) {
					setMovingToId(null);
					toast.error(
						"The branch couldn't be moved. It still runs on its previous size with all its data.",
					);
				}
			} catch (error) {
				console.warn("Failed to check the move", error);
			}
		}, MOVE_CHECK_MS);
		return () => clearInterval(timer);
	}, [branchId, movingToId]);

	const findSize = (id: string | null): PlanSize | undefined =>
		plans.flatMap((plan) => plan.postgres).find((size) => size.id === id);
	const sizes = plans.flatMap((plan) => plan.postgres);
	const current = findSize(currentId);
	const selected = findSize(selectedId);
	const movingTo = findSize(movingToId);
	const toLite = !isPaidSize(selectedId);
	const changesDisk = toLite || !isPaidSize(currentId);
	const price = (size: PlanSize | undefined) => {
		const cents = sizeCents(size, disk);
		return cents === null ? null : formatPrice(cents);
	};

	const changeSize = async () => {
		if (!selected) return;
		setSaving(true);
		try {
			const { moving } = await managedHostingRequest<{ moving?: boolean }>(
				`/project_branches/${branchId}/size`,
				{ method: "PUT", body: { postgres_id: selected.id } },
			);
			if (moving) setMovingToId(selected.id);
			else setCurrentId(selected.id);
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
						{movingTo
							? `Moving from ${current.name} to ${movingTo.name}. This takes a few minutes, and you can leave this page.`
							: `This branch runs on ${current.name}.`}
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
							disabled={
								!selected || selectedId === currentId || Boolean(movingToId)
							}
						>
							{movingToId && <Loader2 className="h-4 w-4 animate-spin" />}
							{movingToId ? "Moving" : "Change size"}
						</Button>
					</div>
				</CardContent>
			</Card>

			{disk && (
				<DiskCard
					branchId={branchId}
					disk={disk}
					fixed={!isPaidSize(currentId)}
					onChange={setDisk}
				/>
			)}

			<Dialog open={confirming} onOpenChange={setConfirming}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Change to {selected?.name}</DialogTitle>
						<DialogDescription>
							The price changes from {price(current)} to{" "}
							<strong>{price(selected)}</strong> a month. You pay by the hour,
							so {current.name} is billed until the change.{" "}
							{changesDisk
								? "Your database moves to a new disk with all its data, which takes a few minutes. It's unavailable for a few seconds at the end, and its connection details stay the same."
								: "Your database will restart and be unavailable for a short time. Your data and disk stay as they are."}
							{toLite &&
								disk &&
								` The disk stays at ${disk.size_gb} GB and doesn't grow on Lite, and the database allows fewer connections and sleeps when it isn't used.`}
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
