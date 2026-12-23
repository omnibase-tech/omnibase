import { For, Show, useStore } from "@builder.io/mitosis";
import type {
	NamespaceDefinitionResponse as NamespaceDefinition,
	ListRolesByTenantRow as Role,
} from "@omnibase/sdk";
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
import PermissionsSelectorTree from "./permissions-selector-tree.lite";

export interface RoleCreateData {
	role_name: string;
	permissions: string[];
}

export interface RoleUpdateData extends RoleCreateData {
	role_id: string;
}

export interface RoleCreatorProps {
	/** Namespaces and the permissions they offer */
	definitions: NamespaceDefinition[];
	/** Existing roles. Entering the name of one switches the form to editing it */
	roles: Role[];
	/** Resources per namespace, keyed by the lowercase namespace name */
	namespaceMap?: Record<string, { id: string; label: string }[]>;
	/** Called when a new role is submitted */
	onRoleCreate?: (roleData: RoleCreateData) => void;
	/** Called when an existing role is submitted */
	onRoleUpdate?: (roleData: RoleUpdateData) => void;
	/** Additional CSS classes */
	className?: string;
}

// Typed here because Mitosis drops type assertions inside useStore
const NO_PERMISSIONS: string[] = [];

// The permission tree matches on lowercase namespaces, e.g. `tenant#can_view_users`
const normalizePermission = (permission: string): string => {
	const end = permission.search(/[:#]/);
	return end === -1
		? permission
		: permission.slice(0, end).toLowerCase() + permission.slice(end);
};

export default function RoleCreator(props: RoleCreatorProps) {
	// Don't name methods `set<StateName>`: the React output generates those setters
	const state = useStore({
		roleName: "",
		editingRoleId: "",
		permissions: NO_PERMISSIONS,
		showSuggestions: false,

		// Vue drops static className strings on child components, so keep them in the store
		contentClassName: "space-y-6",

		get suggestions() {
			const query = state.roleName.trim().toLowerCase();
			return (props.roles || [])
				.map((role) => role.roleName)
				.filter((name) => name.toLowerCase().includes(query));
		},
		get canSubmit() {
			return state.roleName.trim() !== "" && state.permissions.length > 0;
		},

		changeRoleName(name: string) {
			state.roleName = name;

			const existing = (props.roles || []).find(
				(role) => role.roleName.toLowerCase() === name.trim().toLowerCase(),
			);
			state.editingRoleId = existing ? existing.id : "";
			if (existing) {
				state.permissions = (existing.permissions || []).map((permission) =>
					normalizePermission(permission),
				);
			}
		},
		handleNameInput(event: any) {
			state.showSuggestions = true;
			state.changeRoleName(event.target.value);
		},
		selectSuggestion(name: string) {
			state.changeRoleName(name);
			state.showSuggestions = false;
		},
		openSuggestions() {
			state.showSuggestions = true;
		},
		closeSuggestions() {
			state.showSuggestions = false;
		},
		updatePermissions(next: string[]) {
			state.permissions = next;
		},
		handleSubmit() {
			if (!state.canSubmit) return;

			const roleData = {
				role_name: state.roleName.trim(),
				permissions: state.permissions,
			};
			if (state.editingRoleId) {
				props.onRoleUpdate?.({ role_id: state.editingRoleId, ...roleData });
			} else {
				props.onRoleCreate?.(roleData);
			}
		},
		handleReset() {
			state.roleName = "";
			state.editingRoleId = "";
			state.permissions = [];
		},
	});

	return (
		<Card className={`w-full max-w-4xl ${props.className || ""}`}>
			<CardHeader>
				<CardTitle>
					{state.editingRoleId
						? `Edit Role: ${state.roleName}`
						: "Create New Role"}
				</CardTitle>
				<CardDescription>
					{state.editingRoleId
						? "Update permissions for this existing role"
						: "Define a new role with specific permissions"}
				</CardDescription>
			</CardHeader>
			<CardContent className={state.contentClassName}>
				<div class="space-y-2">
					<Label htmlFor="role-name">Role Name</Label>
					<div class="relative">
						<Input
							id="role-name"
							type="text"
							autoComplete="off"
							placeholder="Enter role name (e.g., admin, developer, viewer)"
							value={state.roleName}
							onInput={(event) => state.handleNameInput(event)}
							onFocus={() => state.openSuggestions()}
							onBlur={() => state.closeSuggestions()}
						/>
						<Show when={state.showSuggestions && state.suggestions.length > 0}>
							<div class="absolute top-full z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-lg">
								<For each={state.suggestions}>
									{(suggestion) => (
										<button
											key={suggestion}
											type="button"
											class="w-full px-4 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
											// Keeps focus in the input, so the list stays open until the click
											onMouseDown={(event) => event.preventDefault()}
											onClick={() => state.selectSuggestion(suggestion)}
										>
											{suggestion}
										</button>
									)}
								</For>
							</div>
						</Show>
					</div>
					<Show when={state.editingRoleId !== ""}>
						<p class="text-xs text-amber-600 dark:text-amber-400">
							Editing existing role - changes will update all users with this
							role
						</p>
					</Show>
				</div>

				<hr class="border-border" />

				<div class="space-y-4">
					<p class="text-sm leading-none font-medium">Permissions</p>
					<PermissionsSelectorTree
						definitions={props.definitions}
						namespaceMap={props.namespaceMap}
						value={state.permissions}
						onChange={(next) => state.updatePermissions(next)}
					/>
				</div>

				<hr class="border-border" />

				<div class="flex justify-end space-x-3">
					<Button variant="outline" onClick={() => state.handleReset()}>
						Reset
					</Button>
					<Button
						disabled={!state.canSubmit}
						onClick={() => state.handleSubmit()}
					>
						{state.editingRoleId ? "Update Role" : "Create Role"}
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}
