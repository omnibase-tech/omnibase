"use client";

import type { EmailDNSRecord, EmailDomain } from "@omnibase/sdk";
import { Check, Copy, RefreshCw } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { type ActionResponse, runAction } from "@/lib/action-result";
import { cn } from "@/lib/utils";

export interface EmailDomainsProps {
	domains: Pick<EmailDomain, "id" | "domain" | "status" | "records">[];
	settings?: Record<string, React.ReactNode>;
	removeWarning?: string;
	onCreate?: (domain: string) => ActionResponse;
	onCheck?: (domainId: string) => ActionResponse;
	onDelete?: (domainId: string) => ActionResponse;
	className?: string;
}

const statuses = {
	pending: {
		label: "Waiting for DNS",
		variant: "warning",
		help: "Add the records below where this domain's DNS is managed. Changes usually show up within an hour, but can take up to 2 days.",
	},
	verified: {
		label: "Verified",
		variant: "success",
		help: "Ready to send. Keep these records in place.",
	},
	taken: {
		label: "Used elsewhere",
		variant: "destructive",
		help: "Someone else has already verified this domain. They need to remove it before you can use it.",
	},
	failed: {
		label: "Records removed",
		variant: "destructive",
		help: "The ownership record is gone, so sending from this domain has stopped. Put it back, then check again.",
	},
	expired: {
		label: "Expired",
		variant: "destructive",
		help: "The records weren't found in time. Remove this domain and add it again.",
	},
} as const;

const purposes: Record<EmailDNSRecord["purpose"], string> = {
	ownership: "Proves the domain is yours",
	dkim: "Signs your emails",
	mail_from: "Handles bounces",
	spf: "Approves the sending server",
	dmarc: "Recommended: tells inboxes what to do with fakes",
};

function CopyValue({ label, value }: { label: string; value: string }) {
	const [copied, setCopied] = useState(false);

	const copy = async () => {
		await navigator.clipboard.writeText(value);
		setCopied(true);
		setTimeout(() => setCopied(false), 1500);
	};

	return (
		<div className="flex items-start gap-1">
			<code className="min-w-40 flex-1 py-1 font-mono text-xs break-all">
				{value}
			</code>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				className="px-1.5 has-[>svg]:px-1.5"
				aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
				onClick={copy}
			>
				{copied ? <Check /> : <Copy />}
			</Button>
		</div>
	);
}

function RecordStatus({ record }: { record: EmailDNSRecord }) {
	if (record.status === "found") {
		return <Badge variant="success">Found</Badge>;
	}
	if (record.status === "unknown") {
		return <Badge>Couldn't check</Badge>;
	}
	return (
		<Badge variant={record.required ? "warning" : "outline"}>
			{record.required ? "Not found" : "Optional"}
		</Badge>
	);
}

export function EmailDNSRecords({ records }: { records: EmailDNSRecord[] }) {
	return (
		<Table>
			<TableHeader className="max-md:hidden">
				<TableRow>
					<TableHead>Type</TableHead>
					<TableHead>Name</TableHead>
					<TableHead>Value</TableHead>
					<TableHead>Status</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{records.map((record) => (
					<TableRow
						key={`${record.type}-${record.name}-${record.value}`}
						className="max-md:flex max-md:flex-wrap max-md:py-2"
					>
						<TableCell className="align-top max-md:order-1 max-md:py-0">
							<div className="py-1 font-mono text-xs">{record.type}</div>
						</TableCell>
						<TableCell className="align-top whitespace-normal max-md:order-3 max-md:w-full max-md:pb-0">
							<CopyValue label="Name" value={record.name} />
							<p className="text-xs text-muted-foreground">
								{purposes[record.purpose]}
							</p>
						</TableCell>
						<TableCell className="align-top whitespace-normal max-md:order-4 max-md:w-full max-md:pt-0">
							<CopyValue label="Value" value={record.value} />
							{record.type === "MX" && (
								<p className="text-xs text-muted-foreground">
									Priority {record.priority}
								</p>
							)}
						</TableCell>
						<TableCell className="align-top max-md:order-2 max-md:ml-auto max-md:py-0">
							<div className="py-1">
								<RecordStatus record={record} />
							</div>
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

function DomainItem({
	domain,
	settings,
	removeWarning,
	onCheck,
	onDelete,
}: {
	domain: EmailDomainsProps["domains"][number];
	settings?: React.ReactNode;
	removeWarning: string;
	onCheck?: EmailDomainsProps["onCheck"];
	onDelete?: EmailDomainsProps["onDelete"];
}) {
	const [open, setOpen] = useState(domain.status !== "verified");
	const [checking, setChecking] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const status = statuses[domain.status];
	const hasRecords = domain.status !== "taken" && domain.status !== "expired";

	const check = async () => {
		setChecking(true);
		setError(
			await runAction(() => onCheck?.(domain.id), "Couldn't check the domain"),
		);
		setChecking(false);
	};

	return (
		<li className="rounded-sm border">
			<div className="flex flex-wrap items-center gap-2 p-3">
				<span className="font-medium break-all">{domain.domain}</span>
				<Badge variant={status.variant}>{status.label}</Badge>
				<div className="ml-auto flex items-center gap-1">
					{hasRecords && (
						<Button
							variant="ghost"
							size="sm"
							aria-expanded={open}
							onClick={() => setOpen(!open)}
						>
							{open ? "Hide records" : "Show records"}
						</Button>
					)}
					{onCheck && (
						<Button
							variant="outline"
							size="sm"
							onClick={check}
							disabled={checking}
						>
							<RefreshCw className={cn(checking && "animate-spin")} />
							{checking ? "Checking..." : "Check again"}
						</Button>
					)}
					{onDelete && (
						<ConfirmDelete
							label={`Remove ${domain.domain}`}
							title={`Remove ${domain.domain}?`}
							description={removeWarning}
							onConfirm={() =>
								runAction(
									() => onDelete(domain.id),
									"Couldn't remove the domain",
								)
							}
						/>
					)}
				</div>
			</div>
			{error && (
				<p role="alert" className="px-3 pb-3 text-sm text-destructive">
					{error}
				</p>
			)}
			{settings && hasRecords && <div className="border-t p-3">{settings}</div>}
			{(open || !hasRecords) && (
				<div className="space-y-3 border-t p-3">
					<p className="text-sm text-muted-foreground">{status.help}</p>
					{hasRecords && <EmailDNSRecords records={domain.records ?? []} />}
					{hasRecords && (
						<p className="text-xs text-muted-foreground">
							Some DNS providers add the domain to the name for you. If yours
							does, leave the domain off the end.
						</p>
					)}
				</div>
			)}
		</li>
	);
}

export function EmailDomains({
	domains,
	settings,
	removeWarning = "Senders that use this domain go back to the default address. You can delete its DNS records afterwards.",
	onCreate,
	onCheck,
	onDelete,
	className,
}: EmailDomainsProps) {
	const [name, setName] = useState("");
	const [adding, setAdding] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const add = async (event: React.FormEvent) => {
		event.preventDefault();
		setAdding(true);
		const failure = await runAction(
			() => onCreate?.(name.trim()),
			"Couldn't add the domain",
		);
		setAdding(false);
		setError(failure);
		if (!failure) setName("");
	};

	return (
		<Card className={cn("w-full", className)}>
			<CardHeader>
				<CardTitle>Email domains</CardTitle>
				<CardDescription>
					Send from your own domain. We recommend a subdomain for each kind of
					email, such as billing.example.com.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{onCreate && (
					<form onSubmit={add} className="space-y-2">
						<Label htmlFor="email-domain">Domain</Label>
						<div className="flex gap-2">
							<Input
								id="email-domain"
								placeholder="mail.example.com"
								autoComplete="off"
								autoCapitalize="none"
								spellCheck={false}
								value={name}
								onChange={(event) => setName(event.target.value)}
								aria-invalid={error !== null}
							/>
							<Button
								type="submit"
								className="h-9"
								disabled={adding || name.trim() === ""}
							>
								{adding ? "Adding..." : "Add domain"}
							</Button>
						</div>
						{error && (
							<p role="alert" className="text-sm text-destructive">
								{error}
							</p>
						)}
					</form>
				)}
				{domains.length === 0 ? (
					<p className="text-sm text-muted-foreground">No domains yet.</p>
				) : (
					<ul className="space-y-3">
						{domains.map((domain) => (
							<DomainItem
								key={domain.id}
								domain={domain}
								settings={settings?.[domain.id]}
								removeWarning={removeWarning}
								onCheck={onCheck}
								onDelete={onDelete}
							/>
						))}
					</ul>
				)}
			</CardContent>
		</Card>
	);
}
