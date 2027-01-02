import type { Meta, StoryObj } from "@storybook/react-vite";
import { LoginForm } from "./login";
import { mockLogin } from "./stories/login";
import type { AuthFlowForm } from "./types";

const meta: Meta<typeof LoginForm> = {
	title: "Auth/Login",
	component: LoginForm,
	parameters: {
		layout: "padded",
		docs: {
			description: {
				component:
					"Presentational login form for native auth flows, with dynamic OIDC provider buttons.",
			},
		},
	},
	tags: ["autodocs"],
};

export default meta;

export const Login: StoryObj<typeof meta> = {
	args: {
		flow: mockLogin as unknown as AuthFlowForm,
		onSubmit: async () => {},
		Header: "Sign In",
		register_url: "/auth/registration",
		recovery_url: "/auth/recovery",
	},
};
