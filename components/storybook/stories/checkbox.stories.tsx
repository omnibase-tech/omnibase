import Checkbox from "@components/react/base/checkbox";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

const meta = {
	title: "Components/Checkbox",
	component: Checkbox,
	args: {
		checked: false,
		disabled: false,
		required: false,
		ariaInvalid: false,
		id: "checkbox",
		name: "checkbox",
		value: "checked",
		label: "Click Me",
	},
	argTypes: {
		checked: {
			control: "boolean",
		},
		disabled: {
			control: "boolean",
		},
		required: {
			control: "boolean",
		},
		ariaInvalid: {
			control: "boolean",
		},
		id: {
			control: "text",
		},
		name: {
			control: "text",
		},
		value: {
			control: "text",
		},
		className: {
			control: "text",
		},
		onCheckedChange: {
			action: "checked changed",
			control: false,
		},
	},
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Checked: Story = {
	args: { checked: true },
};

export const Disabled: Story = {
	args: { disabled: true },
};

export const DisabledChecked: Story = {
	args: { disabled: true, checked: true },
};

export const Invalid: Story = {
	args: { ariaInvalid: true },
};

export const Controlled: Story = {
	render: (args) => {
		const [value, setValue] = useState(false);
		return (
			<Checkbox
				{...args}
				checked={value}
				onCheckedChange={(checked) => {
					setValue(checked);
					args.onCheckedChange?.(checked);
				}}
			/>
		);
	},
};
