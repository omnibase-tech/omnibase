import { Show, useStore } from "@builder.io/mitosis";
import Button from "../base/button.lite";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../base/card";
import Select from "../base/select.lite";

export interface UserInviteData {
	email: string;
	role: string;
	inviteUrl: string;
}

export interface UserInviteProps {
	/** Roles the invited user can be given */
	roles: string[];
	/** Called with the invite data when the form is submitted. Throwing shows the error message */
	onInvite?: (inviteData: UserInviteData) => void | Promise<void>;
	/** Additional CSS classes */
	className?: string;
}

export default function UserInvite(props: UserInviteProps) {
	const state = useStore({
		email: "",
		selectedRole: "",
		isSubmitting: false,
		error: "",
		selectClassName: "w-full",
		isValidEmail(email: string): boolean {
			const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
			return emailRegex.test(email);
		},
		get emailInvalid() {
			return state.email !== "" && !state.isValidEmail(state.email);
		},
		get formValid() {
			return (
				state.email.trim() !== "" &&
				state.isValidEmail(state.email) &&
				state.selectedRole !== ""
			);
		},
		get roleOptions() {
			if (props.roles.length === 0) {
				return [
					{ value: "no-roles", label: "No roles available", disabled: true },
				];
			}
			return props.roles.map((role) => ({ value: role, label: role }));
		},
		async handleSubmit(event: any) {
			event.preventDefault();
			state.error = "";

			if (!state.formValid) {
				state.error = "Please fill in all fields with valid data";
				return;
			}

			state.isSubmitting = true;

			try {
				const inviteData: UserInviteData = {
					email: state.email.trim(),
					role: state.selectedRole,
					inviteUrl: "",
				};

				await props.onInvite?.(inviteData);

				state.email = "";
				state.selectedRole = "";
			} catch (err) {
				state.error =
					err instanceof Error ? err.message : "Failed to send invitation";
			} finally {
				state.isSubmitting = false;
			}
		},
		handleEmailInput(event: any) {
			state.email = event.target.value;
		},
		handleReset() {
			state.email = "";
			state.selectedRole = "";
			state.error = "";
		},
	});

	return (
		<Card className={`w-full max-w-2xl ${props.className || ""}`}>
			<CardHeader>
				<CardTitle>Invite User</CardTitle>
				<CardDescription>
					Send an invitation to a new user to join your organization
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={(event) => state.handleSubmit(event)} class="space-y-6">
					<div class="space-y-2">
						<label class="label" for="email">
							Email Address
						</label>
						<input
							id="email"
							class="input"
							type="email"
							placeholder="colleague@company.com"
							value={state.email}
							onInput={(event) => state.handleEmailInput(event)}
							aria-invalid={state.emailInvalid}
						/>
						<Show when={state.emailInvalid}>
							<p class="text-xs text-destructive">
								Please enter a valid email address
							</p>
						</Show>
					</div>

					<div class="space-y-2">
						<label class="label" for="role">
							Role
						</label>
						<Select
							id="role"
							className={state.selectClassName}
							options={state.roleOptions}
							value={state.selectedRole}
							placeholder="Select a role"
							onChange={(value) => (state.selectedRole = value)}
						/>
						<p class="text-xs text-muted-foreground">
							The role determines what permissions the user will have
						</p>
					</div>

					<Show when={state.error}>
						<div class="p-3 rounded-md bg-destructive/10 border border-destructive/20">
							<p class="text-sm text-destructive">{state.error}</p>
						</div>
					</Show>

					<div class="flex justify-end space-x-2">
						<Button
							type="button"
							variant="outline"
							onClick={() => state.handleReset()}
							disabled={state.isSubmitting}
						>
							Reset
						</Button>
						<Button
							type="submit"
							disabled={!state.formValid || state.isSubmitting}
						>
							{state.isSubmitting ? "Sending..." : "Send Invitation"}
						</Button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
}
