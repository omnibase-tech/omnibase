import Select from "@components/react/base/select";
import type { Meta, StoryObj } from "@storybook/react-vite";

const options = [
	{ value: "apple", label: "Apple" },
	{ value: "banana", label: "Banana" },
	{ value: "cherry", label: "Cherry", disabled: true },
];

const meta = {
	title: "Components/Select",
	component: Select,
	args: {
		options,
		placeholder: "Pick a fruit",
	},
	argTypes: {
		disabled: { control: "boolean" },
		placeholder: { control: "text" },
	},
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithValue: Story = { args: { value: "banana" } };
export const Disabled: Story = { args: { disabled: true } };
