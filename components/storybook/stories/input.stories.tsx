import Input from "@components/react/base/input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

const meta = {
	title: "Components/Input",
	component: Input,
	args: {
		placeholder: "Enter text",
		type: "text",
	},
	argTypes: {
		type: {
			control: "select",
			options: ["text", "email", "password", "number", "search", "file"],
		},
		placeholder: { control: "text" },
		value: { control: "text" },
		disabled: { control: "boolean" },
		required: { control: "boolean" },
		readOnly: { control: "boolean" },
		ariaInvalid: { control: "boolean" },
	},
	decorators: [
		(Story) => (
			<div style={{ width: 320 }}>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Email: Story = {
	args: { type: "email", placeholder: "billing@example.com" },
};
export const Password: Story = {
	args: { type: "password", placeholder: "Password" },
};
export const WithValue: Story = {
	args: { value: "Acme Corp", readOnly: true },
};
export const Disabled: Story = {
	args: { disabled: true, placeholder: "Disabled input" },
};
export const Invalid: Story = {
	args: { ariaInvalid: true, value: "not-an-email", type: "email" },
};
export const File: Story = {
	args: { type: "file" },
};

export const Controlled: Story = {
	render: (args) => {
		const [value, setValue] = useState("");
		return (
			<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
				<Input
					{...args}
					value={value}
					onInput={(event) => setValue(event.target.value)}
				/>
				<span>Typed: {value || "nothing yet"}</span>
			</div>
		);
	},
};
