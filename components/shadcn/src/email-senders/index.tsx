"use client";

import type {
	CreateEmailSenderRequest,
	EmailDomain,
	EmailSender,
	UpdateEmailSenderRequest,
} from "@omnibase/sdk";
import { Pencil, Plus } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { type ActionResponse, runAction } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import {
	isSenderName,
	PROJECT_ADDRESS,
	senderForm,
	senderSettings,
} from "./sender-form";

export interface EmailSendersProps {
	senders: EmailSender[];
	domains?: EmailDomain[];
	onCreate?: (sender: CreateEmailSenderRequest) => ActionResponse;
	onUpdate?: (
		senderId: string,
		settings: UpdateEmailSenderRequest,
	) => ActionResponse;
	onDelete?: (senderId: string) => ActionResponse;
	defaultAddressLabel?: string;
	className?: string;
}

interface SenderDialogProps {
	sender?: EmailSender;
	domains: EmailDomain[];
	defaultAddressLabel: string;
	onSave: (
		name: string,
		settings: UpdateEmailSenderRequest,
	) => Promise<string | null>;
	children: React.ReactNode;
}

function SenderDialog({
	sender,
	domains,
	defaultAddressLabel,
	onSave,
	children,
}: SenderDialogProps) {
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState(() => senderForm(sender));
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const domain = domains.find((item) => item.id === form.domainId);
	const nameInvalid = form.name !== "" && !isSenderName(form.name);

	const change = (changes: Partial<typeof form>) =>
		setForm((current) => ({ ...current, ...changes }));

	const save = async (event: React.FormEvent) => {
		event.preventDefault();
		event.stopPropagation();
		setSaving(true);
		const failure = await onSave(form.name, senderSettings(form, domains));
		setSaving(false);
		setError(failure);
		if (!failure) setOpen(false);
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				setError(null);
				if (next) setForm(senderForm(sender));
			}}
		>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{sender ? `Edit ${sender.name}` : "New sender"}
					</DialogTitle>
					<DialogDescription>
						Use one sender for each kind of email, so problems with one don't
						affect the others.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={save} className="space-y-4">
					{!sender && (
						<div className="space-y-2">
							<Label htmlFor="sender-name">Name</Label>
							<Input
								id="sender-name"
								placeholder="billing"
								autoComplete="off"
								autoCapitalize="none"
								spellCheck={false}
								value={form.name}
								onChange={(event) => change({ name: event.target.value })}
								aria-invalid={nameInvalid}
							/>
							<p
								className={cn(
									"text-xs",
									nameInvalid ? "text-destructive" : "text-muted-foreground",
								)}
							>
								Lowercase letters, numbers and hyphens. It can't be changed
								later.
							</p>
						</div>
					)}
					<div className="space-y-2">
						<Label htmlFor="sender-from-name">Display name</Label>
						<Input
							id="sender-from-name"
							placeholder="Acme Billing"
							maxLength={100}
							value={form.fromName}
							onChange={(event) => change({ fromName: event.target.value })}
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="sender-domain">Send from</Label>
						<Select
							value={form.domainId}
							onValueChange={(domainId) => change({ domainId })}
						>
							<SelectTrigger id="sender-domain" className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value={PROJECT_ADDRESS}>
									{defaultAddressLabel}
								</SelectItem>
								{domains.map((item) => (
									<SelectItem key={item.id} value={item.id}>
										{item.domain}
										{item.status !== "verified" && " (not verified yet)"}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{domain && domain.status !== "verified" && (
							<p className="text-xs text-muted-foreground">
								Emails use the default address until this domain is verified.
							</p>
						)}
					</div>
					{domain && (
						<div className="space-y-2">
							<Label htmlFor="sender-mailbox">Address</Label>
							<div className="flex items-center gap-2">
								<Input
									id="sender-mailbox"
									placeholder={form.name || "hello"}
									autoComplete="off"
									autoCapitalize="none"
									spellCheck={false}
									value={form.mailbox}
									onChange={(event) => change({ mailbox: event.target.value })}
								/>
								<span className="max-w-3/5 shrink-0 text-sm text-muted-foreground break-all">
									@{domain.domain}
								</span>
							</div>
						</div>
					)}
					<div className="flex items-center gap-2">
						<Checkbox
							id="sender-default"
							checked={form.isDefault}
							onCheckedChange={(checked) =>
								change({ isDefault: checked === true })
							}
						/>
						<Label htmlFor="sender-default">
							Use this sender when an email doesn't name one
						</Label>
					</div>
					{error && (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					)}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setOpen(false)}
							disabled={saving}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={saving || !isSenderName(form.name)}>
							{saving ? "Saving..." : sender ? "Save" : "Create sender"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function EmailSenders({
	senders,
	domains = [],
	onCreate,
	onUpdate,
	onDelete,
	defaultAddressLabel = "The default address",
	className,
}: EmailSendersProps) {
	return (
		<Card className={cn("w-full", className)}>
			<CardHeader>
				<CardTitle>Email senders</CardTitle>
				<CardDescription>
					Each sender has its own name, address and sending reputation.
				</CardDescription>
				{onCreate && (
					<CardAction>
						<SenderDialog
							domains={domains}
							defaultAddressLabel={defaultAddressLabel}
							onSave={(name, settings) =>
								runAction(
									() => onCreate({ name, ...settings }),
									"Couldn't create the sender",
								)
							}
						>
							<Button>
								<Plus />
								New sender
							</Button>
						</SenderDialog>
					</CardAction>
				)}
			</CardHeader>
			<CardContent>
				{senders.length === 0 ? (
					<p className="text-sm text-muted-foreground">No senders yet.</p>
				) : (
					<ul className="divide-y rounded-sm border">
						{senders.map((sender) => (
							<li key={sender.id} className="flex items-center gap-3 p-3">
								<div className="min-w-0 flex-1 space-y-1">
									<div className="flex flex-wrap items-center gap-2">
										<span className="font-medium">{sender.name}</span>
										{sender.isDefault && <Badge>Default</Badge>}
										{sender.status === "pending" && (
											<Badge variant="warning">Setting up</Badge>
										)}
										{sender.domain && sender.domainStatus !== "verified" && (
											<Badge variant="warning">Domain not verified</Badge>
										)}
									</div>
									<p className="text-sm text-muted-foreground break-all">
										{sender.fromName && `${sender.fromName} · `}
										{sender.address ?? defaultAddressLabel}
									</p>
								</div>
								{onUpdate && (
									<SenderDialog
										sender={sender}
										domains={domains}
										defaultAddressLabel={defaultAddressLabel}
										onSave={(_, settings) =>
											runAction(
												() => onUpdate(sender.id, settings),
												"Couldn't save the sender",
											)
										}
									>
										<Button
											variant="ghost"
											size="sm"
											aria-label={`Edit ${sender.name}`}
										>
											<Pencil />
										</Button>
									</SenderDialog>
								)}
								{onDelete && (
									<ConfirmDelete
										label={`Remove ${sender.name}`}
										title={`Remove ${sender.name}?`}
										description="Emails that name this sender will fail until you change them."
										onConfirm={() =>
											runAction(
												() => onDelete(sender.id),
												"Couldn't remove the sender",
											)
										}
									/>
								)}
							</li>
						))}
					</ul>
				)}
			</CardContent>
		</Card>
	);
}
