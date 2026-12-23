import Popover from "@components/react/base/popover";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

const meta = {
	title: "Components/Popover",
	component: Popover,
	args: {
		open: true,
		align: "start",
		className: "",
	},
	argTypes: {
		open: {
			control: "boolean",
		},
		align: {
			control: "select",
			options: ["start", "center", "end"],
		},
		className: {
			control: "text",
		},
		onOpenChange: {
			action: "open changed",
			control: false,
		},
		children: {
			control: false,
		},
	},
	decorators: [
		(Story) => (
			<div className="relative flex min-h-64 items-start justify-center pt-12">
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Controlled: Story = {
	args: {
		open: false,
	},
	render: (args) => {
		const [open, setOpen] = useState(args.open);

		return (
			<div className="relative flex flex-col items-center gap-4">
				<button
					type="button"
					className="rounded-md border py-2 text-sm"
					onClick={() => setOpen((prev) => !prev)}
				>
					<span className="mx-4">{open ? "Close" : "Open"}</span>
				</button>

				<div className="relative">
					<Popover
						{...args}
						open={open}
						onOpenChange={(value) => {
							setOpen(value);
							args.onOpenChange?.(value);
						}}
					>
						<div>
							<h3 className="mb-2 font-semibold">Controlled Popover</h3>
							<p className="text-sm text-muted-foreground">
								Click outside to close this popover.
							</p>
						</div>
					</Popover>
				</div>
			</div>
		);
	},
};
