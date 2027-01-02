"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setMailbox } from "./actions";

export function MailboxForm({
	domainId,
	domain,
	mailbox,
}: {
	domainId: string;
	domain: string;
	mailbox: string;
}) {
	const [value, setValue] = useState(mailbox);
	const [saving, startSaving] = useTransition();
	const id = `mailbox-${domainId}`;

	const save = () =>
		startSaving(async () => {
			const result = await setMailbox(domainId, value);
			if (result.error) toast.error(result.error);
			else toast.success("Address saved");
		});

	return (
		<form action={save} className="space-y-2">
			<Label htmlFor={id}>Send from</Label>
			<div className="flex flex-wrap items-center gap-2">
				<Input
					id={id}
					className="w-40"
					autoCapitalize="none"
					autoComplete="off"
					spellCheck={false}
					placeholder="noreply"
					value={value}
					onChange={(event) => setValue(event.target.value)}
				/>
				<span className="text-sm text-muted-foreground break-all">
					@{domain}
				</span>
				<Button
					type="submit"
					variant="outline"
					size="sm"
					disabled={saving || value.trim() === mailbox}
				>
					{saving ? "Saving..." : "Save"}
				</Button>
			</div>
		</form>
	);
}
