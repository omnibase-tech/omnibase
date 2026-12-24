import { For, Show, useStore } from "@builder.io/mitosis";
import Button from "../base/button.lite";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../base/card";
import Select from "../base/select.lite";

export interface TenantUser {
	userId: string;
	firstName: string;
	lastName: string;
	email: string;
	role: string;
}

export interface UserViewerProps {
	/** Users to show in the table */
	users: TenantUser[];
	/** Roles a user can be changed to */
	availableRoles: string[];
	/** Shows the role dropdown and remove button when true */
	canEditUsers: boolean;
	/** Called when a role is changed. The role select is only editable when this is set */
	onRoleUpdate?: (userId: string, newRole: string) => void | Promise<void>;
	/** Called after the user confirms the removal. The remove button only shows when this is set */
	onRemoveUser?: (userId: string) => void | Promise<void>;
	/** Additional CSS classes */
	className?: string;
}

export default function UserViewer(props: UserViewerProps) {
	const state = useStore({
		searchQuery: "",
		isUpdating: {},
		selectClassName: "w-full",
		getInitials(firstName: string, lastName: string): string {
			return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
		},
		get description() {
			return props.canEditUsers
				? "View and manage users in your organization"
				: "View users in your organization";
		},
		get canEditRoles() {
			return Boolean(props.canEditUsers && props.onRoleUpdate);
		},
		get canRemove() {
			return Boolean(props.canEditUsers && props.onRemoveUser);
		},
		get roleOptions() {
			return props.availableRoles.map((role) => ({ value: role, label: role }));
		},
		get filteredUsers() {
			if (!state.searchQuery.trim()) return props.users;

			const query = state.searchQuery.toLowerCase();
			return props.users.filter(
				(user) =>
					user.firstName.toLowerCase().includes(query) ||
					user.lastName.toLowerCase().includes(query) ||
					user.email.toLowerCase().includes(query) ||
					user.role.toLowerCase().includes(query),
			);
		},
		handleSearchInput(event: any) {
			state.searchQuery = event.target.value;
		},
		isRowUpdating(userId: string): boolean {
			return Boolean((state.isUpdating as any)[userId]);
		},
		setUpdating(userId: string, value: boolean) {
			state.isUpdating = { ...state.isUpdating, [userId]: value };
		},
		async handleRoleUpdate(userId: string, newRole: string) {
			if (!props.onRoleUpdate) return;

			state.setUpdating(userId, true);
			try {
				await props.onRoleUpdate(userId, newRole);
			} catch (error) {
				console.error("Failed to update role:", error);
			} finally {
				state.setUpdating(userId, false);
			}
		},
		async handleRemoveUser(userId: string) {
			if (!props.onRemoveUser) return;

			const confirmed = (globalThis as any).confirm(
				"Are you sure you want to remove this user from the organization?",
			);
			if (!confirmed) return;

			state.setUpdating(userId, true);
			try {
				await props.onRemoveUser(userId);
			} catch (error) {
				console.error("Failed to remove user:", error);
			} finally {
				state.setUpdating(userId, false);
			}
		},
	});

	return (
		<Card className={`w-full max-w-6xl ${props.className || ""}`}>
			<CardHeader>
				<CardTitle>Team Members</CardTitle>
				<CardDescription>{state.description}</CardDescription>
			</CardHeader>
			<CardContent>
				<div class="mb-6">
					<label class="label sr-only" for="search">
						Search users
					</label>
					<div class="relative">
						<svg
							class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<title>search icon</title>
							<path d="m21 21-4.34-4.34" />
							<circle cx="11" cy="11" r="8" />
						</svg>
						<input
							id="search"
							class="input pl-10"
							type="text"
							placeholder="Search by name, email, or role..."
							value={state.searchQuery}
							onInput={(event) => state.handleSearchInput(event)}
						/>
					</div>
					<p class="mt-2 text-xs text-muted-foreground">
						Showing {state.filteredUsers.length} of {props.users.length} users
					</p>
				</div>

				<Show
					when={state.filteredUsers.length > 0}
					else={
						<div class="rounded-lg border py-12 text-center">
							<p class="text-muted-foreground">
								{state.searchQuery
									? "No users found matching your search"
									: "No users in this organization yet"}
							</p>
						</div>
					}
				>
					<div class="overflow-hidden rounded-lg border">
						<div class="table-container">
							<table class="table">
								<thead>
									<tr>
										<th class="w-75">User</th>
										<th>Email</th>
										<th class="w-45">Role</th>
										<Show when={state.canRemove}>
											<th class="w-25 text-right">Actions</th>
										</Show>
									</tr>
								</thead>
								<tbody>
									<For each={state.filteredUsers}>
										{(user) => (
											<tr key={user.userId}>
												<td class="font-medium">
													<div class="flex items-center gap-3">
														<span class="avatar">
															<span>
																{state.getInitials(
																	user.firstName,
																	user.lastName,
																)}
															</span>
														</span>
														<div>
															<div class="font-medium">
																{`${user.firstName} ${user.lastName}`}
															</div>
															<div class="text-xs text-muted-foreground md:hidden">
																{user.email}
															</div>
														</div>
													</div>
												</td>
												<td class="hidden md:table-cell">{user.email}</td>
												<td>
													<Show
														when={state.canEditRoles}
														else={
															<span class="text-sm font-medium capitalize">
																{user.role}
															</span>
														}
													>
														<Select
															className={state.selectClassName}
															options={state.roleOptions}
															value={user.role}
															disabled={state.isRowUpdating(user.userId)}
															onChange={(newRole) =>
																state.handleRoleUpdate(user.userId, newRole)
															}
														/>
													</Show>
												</td>
												<Show when={state.canRemove}>
													<td class="text-right">
														<Button
															variant="ghost"
															size="icon"
															onClick={() =>
																state.handleRemoveUser(user.userId)
															}
															disabled={state.isRowUpdating(user.userId)}
														>
															<svg
																class="size-4"
																xmlns="http://www.w3.org/2000/svg"
																viewBox="0 0 24 24"
																fill="none"
																stroke="currentColor"
																stroke-width="2"
																stroke-linecap="round"
																stroke-linejoin="round"
															>
																<title>remove user icon</title>
																<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
																<circle cx="9" cy="7" r="4" />
																<line x1="17" x2="22" y1="8" y2="13" />
																<line x1="22" x2="17" y1="8" y2="13" />
															</svg>
															<span class="sr-only">Remove user</span>
														</Button>
													</td>
												</Show>
											</tr>
										)}
									</For>
								</tbody>
							</table>
						</div>
					</div>
				</Show>
			</CardContent>
		</Card>
	);
}
