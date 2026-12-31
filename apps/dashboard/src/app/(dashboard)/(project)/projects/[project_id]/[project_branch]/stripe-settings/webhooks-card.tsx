"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/copy-button";
import { RevealButton } from "@/components/reveal-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { managedHostingRequest } from "@/lib/billing";
import { formatTimestamp } from "@/lib/date";

interface Webhook {
	id: string;
	webhook_id: string;
	callback_url: string;
	events: string[];
}

export interface WebhookDelivery {
	id: string;
	webhook_id: string;
	event_id: string;
	event_type: string;
	delivered: boolean;
	status_code: number | null;
	attempts: number;
	error: string | null;
	created_at: string;
}

function WebhookRow({
	branchId,
	webhook,
}: {
	branchId: string;
	webhook: Webhook;
}) {
	const [secret, setSecret] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const toggle = async () => {
		if (secret !== null) {
			setSecret(null);
			return;
		}
		setLoading(true);
		try {
			const result = await managedHostingRequest<{ secret: string }>(
				`/project_branches/${branchId}/webhooks/${webhook.id}/secret`,
			);
			setSecret(result.secret);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to get the secret",
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="space-y-3 rounded-lg border p-3">
			<div>
				<p className="text-sm font-medium">{webhook.webhook_id}</p>
				<p className="break-all font-mono text-xs text-muted-foreground">
					{webhook.callback_url}
				</p>
			</div>
			<div className="flex items-end justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs text-muted-foreground">Signing secret</p>
					<p className="mt-1 break-all font-mono text-sm">
						{secret ?? "••••••••••••••••"}
					</p>
				</div>
				<div className="flex shrink-0 gap-2">
					<RevealButton
						isRevealed={secret !== null}
						isLoading={loading}
						onToggle={toggle}
					/>
					<CopyButton value={secret} label="Signing secret" />
				</div>
			</div>
			<div className="flex flex-wrap gap-1">
				{webhook.events.map((event) => (
					<Badge key={event} variant="secondary" className="font-mono">
						{event}
					</Badge>
				))}
			</div>
		</div>
	);
}

function DeliveryResult({ delivery }: { delivery: WebhookDelivery }) {
	if (delivery.delivered) {
		return <Badge variant="outline">Delivered</Badge>;
	}
	return (
		<div className="space-y-1">
			<Badge variant="destructive">
				{delivery.status_code ? `Failed (${delivery.status_code})` : "Failed"}
			</Badge>
			<p className="text-xs text-muted-foreground">
				{delivery.error ?? "Your app returned an error"}
				{delivery.attempts > 1 && `, tried ${delivery.attempts} times`}
			</p>
		</div>
	);
}

export function WebhooksCard({ branchId }: { branchId: string }) {
	const [webhooks, setWebhooks] = useState<Webhook[] | null>(null);
	const [deliveries, setDeliveries] = useState<WebhookDelivery[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const load = useCallback(async () => {
		setLoading(true);
		try {
			const [list, log] = await Promise.all([
				managedHostingRequest<{ webhooks: Webhook[] }>(
					`/project_branches/${branchId}/webhooks`,
				),
				managedHostingRequest<{ deliveries: WebhookDelivery[] }>(
					`/project_branches/${branchId}/webhooks/deliveries`,
				),
			]);
			setWebhooks(list.webhooks);
			setDeliveries(log.deliveries);
			setError(null);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to load webhooks");
		} finally {
			setLoading(false);
		}
	}, [branchId]);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<>
			<Card>
				<CardHeader>
					<CardTitle>Webhooks</CardTitle>
					<CardDescription>
						The addresses this branch sends Stripe events to. Your app uses the
						signing secret to check that an event is real.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-3">
					{error && <p className="text-sm text-destructive">{error}</p>}
					{!error && webhooks === null && (
						<p className="text-sm text-muted-foreground">Loading...</p>
					)}
					{webhooks?.length === 0 && (
						<p className="text-sm text-muted-foreground">
							No webhooks yet. Add one to your Stripe config and run{" "}
							<code>omnibase sync</code>.
						</p>
					)}
					{webhooks?.map((webhook) => (
						<WebhookRow
							key={webhook.id}
							branchId={branchId}
							webhook={webhook}
						/>
					))}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<div className="flex items-start justify-between gap-3">
						<div className="space-y-1.5">
							<CardTitle>Event log</CardTitle>
							<CardDescription>
								The last 100 events sent to your webhooks in the past 7 days.
							</CardDescription>
						</div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={load}
							disabled={loading}
						>
							<RefreshCw className={loading ? "animate-spin" : ""} />
							Refresh
						</Button>
					</div>
				</CardHeader>
				<CardContent>
					{deliveries?.length === 0 && (
						<p className="text-sm text-muted-foreground">
							No events in the past 7 days.
						</p>
					)}
					{deliveries && deliveries.length > 0 && (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Event</TableHead>
									<TableHead>Result</TableHead>
									<TableHead>Webhook</TableHead>
									<TableHead>Time</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{deliveries.map((delivery) => (
									<TableRow key={delivery.id}>
										<TableCell>
											<p className="font-medium">{delivery.event_type}</p>
											<p className="font-mono text-xs text-muted-foreground">
												{delivery.event_id}
											</p>
										</TableCell>
										<TableCell>
											<DeliveryResult delivery={delivery} />
										</TableCell>
										<TableCell>{delivery.webhook_id}</TableCell>
										<TableCell>
											{formatTimestamp(delivery.created_at)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>
		</>
	);
}
