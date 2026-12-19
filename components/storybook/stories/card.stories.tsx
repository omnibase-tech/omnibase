import Card from "@components/react/base/card";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
	title: "Components/Card",
	component: Card,
	args: {
		title: "Card title",
		description: "A short description of what this card is about",
		children: <p>Card content goes here.</p>,
		className: "w-96",
	},
	argTypes: {
		size: { control: "radio", options: ["default", "sm"] },
		title: { control: "text" },
		description: { control: "text" },
	},
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = { args: { size: "sm" } };
export const TitleOnly: Story = { args: { description: undefined } };
export const WithoutHeader: Story = {
	args: { title: undefined, description: undefined },
};
