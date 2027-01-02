"use client";

import { useActionState } from "react";
import { sendTestEmail } from "@/app/(app)/email/actions";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";

export function TestEmailForm({ senders }: { senders: string[] }) {
	const [result, action, pending] = useActionState(sendTestEmail, null);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Send a test</CardTitle>
				<CardDescription>
					Sends an email to you, to check a sender works.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form action={action} className="flex flex-wrap items-center gap-2">
					<select
						name="sender"
						aria-label="Sender"
						className="h-9 rounded-md border bg-background px-3 text-sm"
					>
						<option value="">Default sender</option>
						{senders.map((name) => (
							<option key={name} value={name}>
								{name}
							</option>
						))}
					</select>
					<Button type="submit" disabled={pending}>
						{pending ? "Sending..." : "Send test"}
					</Button>
					{result && (
						<p role="status" className="text-sm text-muted-foreground">
							{result.message}
						</p>
					)}
				</form>
			</CardContent>
		</Card>
	);
}
