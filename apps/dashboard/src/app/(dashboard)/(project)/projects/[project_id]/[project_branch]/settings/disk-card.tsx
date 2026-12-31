"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { managedHostingRequest } from "@/lib/billing";
import formatPrice from "@/lib/currency";
import { type BranchDisk, diskMaxError, extraDiskCents } from "@/lib/plans";

interface DiskCardProps {
	branchId: string;
	disk: BranchDisk;
	onChange: (disk: BranchDisk) => void;
}

export function DiskCard({ branchId, disk, onChange }: DiskCardProps) {
	const [maxGb, setMaxGb] = useState(String(disk.max_gb));
	const [saving, setSaving] = useState(false);
	const fixed = disk.largest_max_gb <= disk.size_gb;
	const error = diskMaxError(disk, maxGb);
	const usedGb = disk.used_bytes === null ? null : disk.used_bytes / 1024 ** 3;

	const save = async () => {
		setSaving(true);
		try {
			const saved = await managedHostingRequest<BranchDisk>(
				`/project_branches/${branchId}/disk`,
				{ method: "PUT", body: { max_gb: Number(maxGb) } },
			);
			onChange(saved);
			setMaxGb(String(saved.max_gb));
			toast.success("Disk maximum saved");
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Failed to save");
		} finally {
			setSaving(false);
		}
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>Database disk</CardTitle>
				<CardDescription>
					{fixed
						? "Disks on the Free plan don't grow. Move your organization to pay as you go for one that does."
						: "The disk grows by itself when it is 80% full."}{" "}
					{disk.included_gb} GB is included, and more costs{" "}
					{formatPrice(disk.extra_gb_month_cents, {
						maximumFractionDigits: 3,
					})}{" "}
					per GB a month.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="flex justify-between text-sm">
					<span>
						{usedGb === null
							? `${disk.size_gb} GB`
							: `${usedGb.toFixed(1)} GB used of ${disk.size_gb} GB`}
					</span>
					<span>
						{formatPrice(extraDiskCents(disk, disk.size_gb))} / month extra
					</span>
				</div>
				{!fixed && (
					<div className="space-y-2">
						<Label htmlFor="disk-max">Maximum size (GB)</Label>
						<div className="flex gap-2">
							<Input
								id="disk-max"
								type="number"
								min={disk.size_gb}
								max={disk.largest_max_gb}
								value={maxGb}
								onChange={(e) => setMaxGb(e.target.value)}
								aria-invalid={error !== null}
								aria-describedby="disk-max-help"
							/>
							<Button
								onClick={save}
								disabled={
									saving || error !== null || Number(maxGb) === disk.max_gb
								}
							>
								Save
							</Button>
						</div>
						<p id="disk-max-help" className="text-xs text-muted-foreground">
							{error ??
								`At the maximum, extra disk would cost ${formatPrice(extraDiskCents(disk, Number(maxGb)))} a month. Disks can't be made smaller once they grow.`}
						</p>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
