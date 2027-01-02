import type { Meta, StoryObj } from "@storybook/react-vite";
import { RecoveryForm } from "./recovery";
import { mockRecoveryCodeFlow, mockRecoveryFlow } from "./stories/recovery";
import type { AuthFlowForm } from "./types";

const meta: Meta<typeof RecoveryForm> = {
	title: "Auth/Recovery",
	component: RecoveryForm,
	parameters: {
		layout: "padded",
		docs: {
			description: {
				component: "Account recovery form component for Ory Kratos flows.",
			},
		},
	},
	tags: ["autodocs"],
};

export default meta;

export const Recovery: StoryObj<typeof meta> = {
	args: {
		flow: mockRecoveryFlow as unknown as AuthFlowForm,
		Header: "Recover Your Account",
	},
};

export const RecoveryCode: StoryObj<typeof meta> = {
	args: {
		flow: mockRecoveryCodeFlow as unknown as AuthFlowForm,
		Header: "Recover Your Account",
		login_url: "/auth/login",
	},
};
