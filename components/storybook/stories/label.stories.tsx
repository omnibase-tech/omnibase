import Input from "@components/react/base/input";
import Label from "@components/react/base/label";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
	title: "Base/Label",
	component: Label,
	args: {
		children: "Organization Name",
	},
	argTypes: {
		htmlFor: { control: "text" },
		id: { control: "text" },
	},
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithInput: Story = {
	args: { htmlFor: "organizationName" },
	render: (args) => (
		<div
			style={{ display: "flex", flexDirection: "column", gap: 8, width: 320 }}
		>
			<Label {...args} />
			<Input id="organizationName" placeholder="Enter organization name" />
		</div>
	),
};

export const WithRequiredInput: Story = {
	args: { htmlFor: "billingEmail", children: "Billing Email" },
	render: (args) => (
		<div
			style={{ display: "flex", flexDirection: "column", gap: 8, width: 320 }}
		>
			<Label {...args} />
			<Input
				id="billingEmail"
				type="email"
				placeholder="Enter billing email"
				required
			/>
		</div>
	),
};

export const WithDisabledInput: Story = {
	args: { htmlFor: "token", children: "Invitation Token" },
	render: (args) => (
		<div
			style={{ display: "flex", flexDirection: "column", gap: 8, width: 320 }}
		>
			<Label {...args} />
			<Input id="token" placeholder="Enter invitation token" disabled />
		</div>
	),
};
