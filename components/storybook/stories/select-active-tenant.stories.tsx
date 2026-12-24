import SelectActiveTenant from "@components/react/components/select-active-tenant";
import type { Meta, StoryObj } from "@storybook/react-vite";

const tenants = [
	{ id: "org-a", name: "Org A" },
	{ id: "org-b", name: "Org B" },
	{ id: "org-c", name: "Org C" },
];

const meta = {
	title: "Components/SelectActiveTenant",
	component: SelectActiveTenant,
	args: {
		tenants,
		placeholder: "Select a tenant",
	},
	argTypes: {
		placeholder: { control: "text" },
	},
} satisfies Meta<typeof SelectActiveTenant>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithValue: Story = { args: { currentTenantId: "org-a" } };
