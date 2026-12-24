import UserInvite from "@components/react/components/user-invite";
import type { Meta, StoryObj } from "@storybook/react-vite";

const roles = ["admin", "editor", "viewer"];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const meta = {
	title: "Components/UserInvite",
	component: UserInvite,
	args: {
		roles,
		onInvite: async (inviteData) => {
			await wait(800);
			console.log("invite", inviteData);
		},
	},
	parameters: { layout: "padded" },
} satisfies Meta<typeof UserInvite>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NoRoles: Story = { args: { roles: [] } };

export const FailingInvite: Story = {
	args: {
		onInvite: async () => {
			await wait(500);
			throw new Error("Failed to send invitation");
		},
	},
};
