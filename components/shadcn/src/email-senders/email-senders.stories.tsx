import type { EmailDomain, EmailSender } from "@omnibase/sdk";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { EmailSenders } from "./index";

const domains: EmailDomain[] = [
	{ name: "billing.example.com", status: "verified" as const },
	{ name: "updates.example.com", status: "pending" as const },
].map(({ name, status }) => ({
	id: name,
	domain: name,
	status,
	records: [],
	createdAt: new Date(),
	checkedAt: null,
	verifiedAt: null,
}));

const sender = (changes: Partial<EmailSender>): EmailSender => ({
	id: changes.name ?? "sender",
	name: "sender",
	fromName: "",
	fromEmail: null,
	address: null,
	domainId: null,
	domain: null,
	domainStatus: null,
	isDefault: false,
	status: "ready",
	createdAt: new Date(),
	...changes,
});

const meta: Meta<typeof EmailSenders> = {
	title: "Components/EmailSenders",
	component: EmailSenders,
	tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof meta>;

const wait = () => new Promise((resolve) => setTimeout(resolve, 300));

export const Interactive: Story = {
	args: {
		domains,
		senders: [
			sender({
				name: "billing",
				fromName: "Acme Billing",
				fromEmail: "invoices@billing.example.com",
				address: "invoices@billing.example.com",
				domainId: "billing.example.com",
				domain: "billing.example.com",
				domainStatus: "verified",
				isDefault: true,
			}),
			sender({
				name: "updates",
				fromName: "Acme",
				domainId: "updates.example.com",
				domain: "updates.example.com",
				domainStatus: "pending",
			}),
		],
	},
	render: function Render(args) {
		const [senders, setSenders] = useState(args.senders);
		return (
			<EmailSenders
				domains={domains}
				senders={senders}
				onCreate={async (created) => {
					await wait();
					if (senders.some((item) => item.name === created.name)) {
						return { error: "A sender with this name already exists" };
					}
					setSenders([...senders, sender(created)]);
				}}
				onUpdate={async (id, settings) => {
					await wait();
					setSenders(
						senders.map((item) =>
							item.id === id
								? { ...item, fromName: settings.fromName ?? "" }
								: item,
						),
					);
				}}
				onDelete={async (id) => {
					await wait();
					setSenders(senders.filter((item) => item.id !== id));
				}}
			/>
		);
	},
};

export const Empty: Story = {
	args: { senders: [], onCreate: wait as () => Promise<void> },
};
