import { onMount, Show, useMetadata, useStore } from "@builder.io/mitosis";
import Button from "../base/button.lite";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../base/card";
import Input from "../base/input.lite";
import Label from "../base/label.lite";

useMetadata({ isAttachedToShadowDom: false });

export interface TenantCreatorConfig {
	createOrganizationText?: string;
	joinOrganizationText?: string;
	defaultMode?: "create" | "join";
	createForm?: {
		organizationName?: {
			label?: string;
			placeholder?: string;
			defaultValue?: string;
		};
		billingEmail?: {
			label?: string;
			placeholder?: string;
			defaultValue?: string;
		};
	};
	joinForm?: {
		token?: {
			label?: string;
			placeholder?: string;
			defaultValue?: string;
		};
	};
}

export interface TenantCreatorFormActions {
	createOrganizationAction?: (formData: FormData) => void | Promise<void>;
	joinOrganizationAction?: (formData: FormData) => void | Promise<void>;
}

export interface TenantCreatorProps {
	config?: TenantCreatorConfig;
	formActions?: TenantCreatorFormActions;
	className?: string;
}

export default function TenantCreator(props: TenantCreatorProps) {
	const state = useStore({
		mode: (props.config?.joinForm?.token?.defaultValue
			? "join"
			: props.config?.defaultMode || "create") as "create" | "join",
		isLoading: false,

		// Vue drops static className strings on child components, so keep them in the store
		contentClassName: "space-y-6",
		submitClassName: "w-full",

		// Form state for create organization
		organizationName:
			props.config?.createForm?.organizationName?.defaultValue || "",
		billingEmail: props.config?.createForm?.billingEmail?.defaultValue || "",

		// Form state for join organization
		token: props.config?.joinForm?.token?.defaultValue || "",

		selectCreate() {
			state.mode = "create";
		},

		selectJoin() {
			state.mode = "join";
		},

		async handleCreateSubmit(e: any) {
			e.preventDefault();
			if (!props.formActions?.createOrganizationAction) return;

			state.isLoading = true;
			try {
				const formData = new FormData(e.target as HTMLFormElement);
				await props.formActions.createOrganizationAction(formData);
			} finally {
				state.isLoading = false;
			}
		},

		async handleJoinSubmit(e: any) {
			e.preventDefault();
			if (!props.formActions?.joinOrganizationAction) return;

			state.isLoading = true;
			try {
				const formData = new FormData(e.target as HTMLFormElement);
				await props.formActions.joinOrganizationAction(formData);
			} finally {
				state.isLoading = false;
			}
		},
	});

	// Auto-fill invite token from URL parameters
	onMount(() => {
		const urlParams = new URLSearchParams(window.location.search);
		const inviteToken = urlParams.get("token");

		if (inviteToken) {
			state.token = inviteToken;
			state.mode = "join"; // Auto-switch to join mode when invite token is present
		}
	});

	return (
		<Card className={`w-full max-w-md mx-auto ${props.className || ""}`}>
			<CardHeader>
				<CardTitle>Organization Setup</CardTitle>
				<CardDescription>
					Choose how you want to get started with your organization.
				</CardDescription>
			</CardHeader>
			<CardContent className={state.contentClassName}>
				{/* Mode Selection */}
				<div class="grid grid-cols-2 rounded-lg bg-muted p-1">
					<label
						class={`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
							state.mode === "create"
								? "bg-background text-foreground shadow-sm"
								: "text-muted-foreground hover:text-foreground"
						} ${state.isLoading ? "pointer-events-none opacity-50" : ""}`}
					>
						<input
							type="radio"
							name="mode"
							value="create"
							checked={state.mode === "create"}
							onChange={() => state.selectCreate()}
							class="sr-only"
							disabled={state.isLoading}
						/>
						{props.config?.createOrganizationText || "Create Organization"}
					</label>
					<label
						class={`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
							state.mode === "join"
								? "bg-background text-foreground shadow-sm"
								: "text-muted-foreground hover:text-foreground"
						} ${state.isLoading ? "pointer-events-none opacity-50" : ""}`}
					>
						<input
							type="radio"
							name="mode"
							value="join"
							checked={state.mode === "join"}
							onChange={() => state.selectJoin()}
							class="sr-only"
							disabled={state.isLoading}
						/>
						{props.config?.joinOrganizationText || "Join Organization"}
					</label>
				</div>

				{/* Create Organization Form */}
				<Show when={state.mode === "create"}>
					<form onSubmit={(e) => state.handleCreateSubmit(e)} class="space-y-4">
						<div class="space-y-2">
							<Label htmlFor="organizationName">
								{props.config?.createForm?.organizationName?.label ||
									"Organization Name"}
							</Label>
							<Input
								id="organizationName"
								name="organizationName"
								type="text"
								placeholder={
									props.config?.createForm?.organizationName?.placeholder ||
									"Enter organization name"
								}
								value={state.organizationName}
								onInput={(e) => (state.organizationName = e.target.value)}
								required
								disabled={state.isLoading}
							/>
						</div>
						<div class="space-y-2">
							<Label htmlFor="billingEmail">
								{props.config?.createForm?.billingEmail?.label ||
									"Billing Email"}
							</Label>
							<Input
								id="billingEmail"
								name="billingEmail"
								type="email"
								placeholder={
									props.config?.createForm?.billingEmail?.placeholder ||
									"Enter billing email"
								}
								value={state.billingEmail}
								onInput={(e) => (state.billingEmail = e.target.value)}
								required
								disabled={state.isLoading}
							/>
						</div>
						<Button
							type="submit"
							className={state.submitClassName}
							disabled={state.isLoading}
						>
							{state.isLoading ? "Creating..." : "Create Organization"}
						</Button>
					</form>
				</Show>

				{/* Join Organization Form */}
				<Show when={state.mode === "join"}>
					<form onSubmit={(e) => state.handleJoinSubmit(e)} class="space-y-4">
						<div class="space-y-2">
							<Label htmlFor="token">
								{props.config?.joinForm?.token?.label || "Invitation Token"}
							</Label>
							<Input
								id="token"
								name="token"
								type="text"
								placeholder={
									props.config?.joinForm?.token?.placeholder ||
									"Enter invitation token"
								}
								value={state.token}
								onInput={(e) => (state.token = e.target.value)}
								required
								disabled={state.isLoading}
							/>
						</div>
						<Button
							type="submit"
							className={state.submitClassName}
							disabled={state.isLoading}
						>
							{state.isLoading ? "Joining..." : "Join Organization"}
						</Button>
					</form>
				</Show>
			</CardContent>
		</Card>
	);
}
