import {
	Alert,
	AlertDescription,
	AlertTitle,
} from "@components/react/base/alert";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
	title: "Components/Alert",
	component: Alert,
	args: {
		variant: "default",
		className: "w-full max-w-lg",
	},
	argTypes: {
		variant: {
			control: "select",
			options: ["default", "destructive", "warning", "success", "info"],
		},
		className: {
			control: "text",
		},
		children: {
			control: false,
		},
	},
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	render: (args) => (
		<Alert {...args}>
			<AlertTitle>Heads up!</AlertTitle>
			<AlertDescription>
				This is a default alert. Use it to display important information to your
				users.
			</AlertDescription>
		</Alert>
	),
};

export const Destructive: Story = {
	args: {
		variant: "destructive",
	},
	render: (args) => (
		<Alert {...args}>
			<AlertTitle>Error</AlertTitle>
			<AlertDescription>
				Something went wrong. Please try again later.
			</AlertDescription>
		</Alert>
	),
};

export const Warning: Story = {
	args: {
		variant: "warning",
	},
	render: (args) => (
		<Alert {...args}>
			<AlertTitle>Warning</AlertTitle>
			<AlertDescription>
				Your subscription is about to expire. Renew it to avoid interruption.
			</AlertDescription>
		</Alert>
	),
};

export const Success: Story = {
	args: {
		variant: "success",
	},
	render: (args) => (
		<Alert {...args}>
			<AlertTitle>Success</AlertTitle>
			<AlertDescription>
				Your changes have been saved successfully.
			</AlertDescription>
		</Alert>
	),
};

export const Info: Story = {
	args: {
		variant: "info",
	},
	render: (args) => (
		<Alert {...args}>
			<AlertTitle>Information</AlertTitle>
			<AlertDescription>
				A new update is available. Check out the latest improvements.
			</AlertDescription>
		</Alert>
	),
};

export const TitleOnly: Story = {
	render: (args) => (
		<Alert {...args}>
			<AlertTitle>Maintenance scheduled</AlertTitle>
		</Alert>
	),
};

export const DescriptionOnly: Story = {
	render: (args) => (
		<Alert {...args}>
			<AlertDescription>This is an alert without a title.</AlertDescription>
		</Alert>
	),
};

export const CustomContent: Story = {
	render: (args) => (
		<Alert {...args}>
			<AlertTitle>New version available</AlertTitle>
			<AlertDescription>
				<p className="mb-2">
					A new version of the application is ready to install.
				</p>
				<button
					type="button"
					className="btn"
					data-variant="outline"
					data-size="sm"
				>
					Install update
				</button>
			</AlertDescription>
		</Alert>
	),
};
