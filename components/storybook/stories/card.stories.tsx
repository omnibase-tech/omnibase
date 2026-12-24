import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@components/react/base/card";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
	title: "Base/Card",
	component: Card,
	args: {
		className: "w-96",
	},
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	render: (args) => (
		<Card {...args}>
			<CardHeader>
				<CardTitle>Card title</CardTitle>
				<CardDescription>
					A short description of what this card is about
				</CardDescription>
			</CardHeader>
			<CardContent>
				<p>Card content goes here.</p>
			</CardContent>
		</Card>
	),
};

export const WithActionAndFooter: Story = {
	render: (args) => (
		<Card {...args}>
			<CardHeader>
				<CardTitle>Team settings</CardTitle>
				<CardDescription>Manage how your team works together</CardDescription>
				<CardAction>
					<button
						type="button"
						className="btn"
						data-variant="outline"
						data-size="sm"
					>
						Edit
					</button>
				</CardAction>
			</CardHeader>
			<CardContent>
				<p>Card content goes here.</p>
			</CardContent>
			<CardFooter>
				<span>Last updated today</span>
			</CardFooter>
		</Card>
	),
};

export const ContentOnly: Story = {
	render: (args) => (
		<Card {...args}>
			<CardContent>
				<p>A card without a header.</p>
			</CardContent>
		</Card>
	),
};
