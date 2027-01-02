"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	defaultDomain,
	type OrganizationEmailDomain,
	projectDomain,
	sendingAddress,
} from "@/lib/email-domains";
import { setDefaultDomain, setProjectDomain } from "./actions";

const none = "none";

function DomainChoice({
	name,
	value,
	fallback,
	address,
	domains,
	onChoose,
}: {
	name: string;
	value?: OrganizationEmailDomain;
	fallback: string;
	address: string;
	domains: OrganizationEmailDomain[];
	onChoose: (domainId: string | null) => Promise<{ error?: string }>;
}) {
	const [saving, startSaving] = useTransition();
	const [chosen, setChosen] = useState<string | null>(null);

	const choose = (next: string) => {
		setChosen(next);
		startSaving(async () => {
			const result = await onChoose(next === none ? null : next);
			if (result.error) toast.error(result.error);
			setChosen(null);
		});
	};

	return (
		<li className="flex flex-wrap items-center justify-between gap-3 py-3">
			<div className="min-w-0">
				<p className="font-medium break-words">{name}</p>
				<p className="text-sm text-muted-foreground wrap-anywhere">
					{value && value.status !== "verified"
						? `${value.domain} isn't verified yet, so emails come from ${address}`
						: `Emails come from ${address}`}
				</p>
			</div>
			<Select
				value={chosen ?? value?.domain_id ?? none}
				onValueChange={choose}
				disabled={saving}
			>
				<SelectTrigger className="w-64 max-w-full" aria-label={name}>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value={none}>{fallback}</SelectItem>
					{domains.map((domain) => (
						<SelectItem key={domain.domain_id} value={domain.domain_id}>
							{domain.domain}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</li>
	);
}

export function SendingAddresses({
	domains,
	projects,
}: {
	domains: OrganizationEmailDomain[];
	projects: { id: string; name: string }[];
}) {
	const current = defaultDomain(domains);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Where emails come from</CardTitle>
				<CardDescription>
					Projects use the organization's default unless you choose another
					domain. Sign-in codes, password resets and app emails all use it.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ul className="divide-y">
					<DomainChoice
						name="Organization default"
						value={current}
						fallback="Shared address"
						address={sendingAddress(domains)}
						domains={domains}
						onChoose={(id) => setDefaultDomain(id, current?.domain_id ?? null)}
					/>
					{projects.map((project) => (
						<DomainChoice
							key={project.id}
							name={project.name}
							value={projectDomain(domains, project.id)}
							fallback="Organization default"
							address={sendingAddress(domains, project.id)}
							domains={domains}
							onChoose={(id) => setProjectDomain(project.id, id)}
						/>
					))}
				</ul>
			</CardContent>
		</Card>
	);
}
