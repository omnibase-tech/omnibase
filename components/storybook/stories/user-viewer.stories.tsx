import UserViewer from "@components/react/components/user-viewer";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

const availableRoles = ["admin", "editor", "viewer"];

const users = [
	{
		userId: "u1",
		firstName: "Ada",
		lastName: "Lovelace",
		email: "ada@example.com",
		role: "admin",
	},
	{
		userId: "u2",
		firstName: "Grace",
		lastName: "Hopper",
		email: "grace@example.com",
		role: "editor",
	},
	{
		userId: "u3",
		firstName: "Alan",
		lastName: "Turing",
		email: "alan@example.com",
		role: "viewer",
	},
	{
		userId: "u4",
		firstName: "Katherine",
		lastName: "Johnson",
		email: "katherine@example.com",
		role: "viewer",
	},
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const meta = {
	title: "Components/UserViewer",
	component: UserViewer,
	args: {
		users,
		availableRoles,
		canEditUsers: true,
		onRoleUpdate: async (userId, newRole) => {
			await wait(500);
			console.log("role update", userId, newRole);
		},
		onRemoveUser: async (userId) => {
			await wait(500);
			console.log("remove user", userId);
		},
	},
	argTypes: {
		canEditUsers: { control: "boolean" },
	},
	parameters: { layout: "padded" },
} satisfies Meta<typeof UserViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ReadOnly: Story = { args: { canEditUsers: false } };

export const RolesOnly: Story = { args: { onRemoveUser: undefined } };

export const RemoveOnly: Story = { args: { onRoleUpdate: undefined } };

export const Empty: Story = { args: { users: [] } };

export const Interactive: Story = {
	render: (args) => {
		const [list, setList] = useState(users);
		return (
			<UserViewer
				{...args}
				users={list}
				onRoleUpdate={async (userId, newRole) => {
					await wait(400);
					setList((current) =>
						current.map((user) =>
							user.userId === userId ? { ...user, role: newRole } : user,
						),
					);
				}}
				onRemoveUser={async (userId) => {
					await wait(400);
					setList((current) =>
						current.filter((user) => user.userId !== userId),
					);
				}}
			/>
		);
	},
};
