import Button from "@components/react/base/button";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
	title: "Components/Button",
	component: Button,
	args: {
		children: "Button",
	},
	argTypes: {
		variant: {
			control: "select",
			options: [
				"primary",
				"secondary",
				"outline",
				"ghost",
				"link",
				"destructive",
			],
		},
		size: {
			control: "select",
			options: [
				"xs",
				"sm",
				"default",
				"lg",
				"icon",
				"icon-xs",
				"icon-sm",
				"icon-lg",
			],
		},
		disabled: { control: "boolean" },
	},
} satisfies Meta<typeof Button>;

const variants = [
	"primary",
	"secondary",
	"outline",
	"ghost",
	"link",
	"destructive",
] as const;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: "primary" } };
export const Secondary: Story = { args: { variant: "secondary" } };
export const Outline: Story = { args: { variant: "outline" } };
export const Ghost: Story = { args: { variant: "ghost" } };
export const Link: Story = { args: { variant: "link" } };
export const Destructive: Story = { args: { variant: "destructive" } };
export const Disabled: Story = { args: { disabled: true } };
export const AllVariants: Story = {
	render: (args) => (
		<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
			{variants.map((variant) => (
				<Button key={variant} {...args} variant={variant}>
					{variant}
				</Button>
			))}
		</div>
	),
};
