"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { leaveOrganization } from "./leave-organization";

export function LeaveRow() {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [error, setError] = useState<string>();
	const [leaving, startLeaving] = useTransition();

	const changeOpen = (next: boolean) => {
		setOpen(next);
		setError(undefined);
	};

	const leave = () =>
		startLeaving(async () => {
			const result = await leaveOrganization();
			if (result.error) {
				setError(result.error);
				return;
			}
			router.push("/");
		});

	return (
		<div className="flex items-center justify-between gap-2">
			<div className="flex flex-col">
				<p>Leave Organization</p>
				<p className="text-xs text-muted-foreground">
					You lose access to its projects. Someone has to invite you to join
					again.
				</p>
			</div>
			<Button onClick={() => changeOpen(true)} variant="outline">
				<LogOut className="w-3 h-3" />
				Leave Organization
			</Button>

			<Dialog open={open} onOpenChange={changeOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Leave Organization</DialogTitle>
						<DialogDescription>
							You lose access to this organization and its projects. Someone has
							to invite you to join again.
						</DialogDescription>
					</DialogHeader>
					{error && (
						<p
							role="alert"
							className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
						>
							{error}
						</p>
					)}
					<DialogFooter>
						<Button
							onClick={() => changeOpen(false)}
							disabled={leaving}
							variant="outline"
						>
							Cancel
						</Button>
						<Button onClick={leave} disabled={leaving} variant="destructive">
							{leaving ? "Leaving..." : "Leave Organization"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
