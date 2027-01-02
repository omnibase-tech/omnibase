import type { EmailDNSRecord, EmailDomain } from "@omnibase/sdk";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { EmailDomains } from "./index";

const records = (
	domain: string,
	status: EmailDNSRecord["status"],
): EmailDNSRecord[] => [
	{
		purpose: "ownership",
		type: "TXT",
		name: `_omnibase.${domain}`,
		value: "omnibase-verify=k3v7x2m9q4w8r1t6",
		required: true,
		status,
	},
	...["abc", "def", "ghi"].map(
		(token): EmailDNSRecord => ({
			purpose: "dkim",
			type: "CNAME",
			name: `${token}7x1m._domainkey.${domain}`,
			value: `${token}7x1m.dkim.amazonses.com`,
			required: true,
			status,
		}),
	),
	{
		purpose: "mail_from",
		type: "MX",
		name: `bounce.${domain}`,
		value: "feedback-smtp.us-east-1.amazonses.com",
		priority: 10,
		required: true,
		status,
	},
	{
		purpose: "spf",
		type: "TXT",
		name: `bounce.${domain}`,
		value: "v=spf1 include:amazonses.com ~all",
		required: true,
		status,
	},
	{
		purpose: "dmarc",
		type: "TXT",
		name: `_dmarc.${domain}`,
		value: "v=DMARC1; p=none;",
		required: false,
		status: status === "found" ? "found" : "missing",
	},
];

const domain = (name: string, status: EmailDomain["status"]): EmailDomain => ({
	id: name,
	domain: name,
	status,
	records: records(name, status === "verified" ? "found" : "missing"),
	createdAt: new Date(),
	checkedAt: new Date(),
	verifiedAt: status === "verified" ? new Date() : null,
});

const meta: Meta<typeof EmailDomains> = {
	title: "Components/EmailDomains",
	component: EmailDomains,
	tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof meta>;

const wait = () => new Promise((resolve) => setTimeout(resolve, 300));

export const Interactive: Story = {
	args: { domains: [domain("billing.example.com", "pending")] },
	render: function Render(args) {
		const [domains, setDomains] = useState(args.domains);
		return (
			<EmailDomains
				domains={domains}
				onCreate={async (name) => {
					await wait();
					if (!name.includes(".")) {
						return { error: "Enter a domain such as mail.example.com" };
					}
					setDomains([...domains, domain(name, "pending")]);
				}}
				onCheck={async (id) => {
					await wait();
					setDomains(
						domains.map((item) =>
							item.id === id ? domain(item.domain, "verified") : item,
						),
					);
				}}
				onDelete={async (id) => {
					await wait();
					setDomains(domains.filter((item) => item.id !== id));
				}}
			/>
		);
	},
};

export const Statuses: Story = {
	args: {
		domains: [
			domain("updates.example.com", "verified"),
			domain("taken.example.com", "taken"),
			domain("old.example.com", "expired"),
		],
		onCheck: wait as () => Promise<void>,
		onDelete: wait as () => Promise<void>,
	},
};

export const Empty: Story = {
	args: { domains: [], onCreate: wait as () => Promise<void> },
};
