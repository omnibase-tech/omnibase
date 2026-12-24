<script context="module" lang="ts">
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
    namespaceMap?: Record<
      string,
      {
        id: string;
        label: string;
      }[]
    >;
    /** Called when a new role is submitted */
    onRoleCreate?: (roleData: RoleCreateData) => void;
    /** Called when an existing role is submitted */
    onRoleUpdate?: (roleData: RoleUpdateData) => void;
    /** Additional CSS classes */
    className?: string;
  }

  // Typed here because Mitosis drops type assertions inside useStore
</script>

<script lang="ts">
  import type {
    NamespaceDefinitionResponse as NamespaceDefinition,
    ListRolesByTenantRow as Role,
  } from "@omnibase/sdk";
  import Button from "../base/button.svelte";
  import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
  } from "../base/card";
  import Input from "../base/input.svelte";
  import Label from "../base/label.svelte";
  import PermissionsSelectorTree from "./permissions-selector-tree.svelte";
  // Typed here because Mitosis drops type assertions inside useStore
  const NO_PERMISSIONS: string[] = [];

  // The permission tree matches on lowercase namespaces, e.g. `tenant#can_view_users`
  // The permission tree matches on lowercase namespaces, e.g. `tenant#can_view_users`
  const normalizePermission = (permission: string): string => {
    const end = permission.search(/[:#]/);
    return end === -1
      ? permission
      : permission.slice(0, end).toLowerCase() + permission.slice(end);
  };

  export let roles: RoleCreatorProps["roles"];
  export let onRoleUpdate: RoleCreatorProps["onRoleUpdate"] = undefined;
  export let onRoleCreate: RoleCreatorProps["onRoleCreate"] = undefined;
  export let className: RoleCreatorProps["className"] = undefined;
  export let definitions: RoleCreatorProps["definitions"];
  export let namespaceMap: RoleCreatorProps["namespaceMap"] = undefined;

  function changeRoleName(name: string) {
    roleName = name;
    const existing = (roles || []).find(
      (role) => role.roleName.toLowerCase() === name.trim().toLowerCase()
    );
    editingRoleId = existing ? existing.id : "";
    if (existing) {
      permissions = (existing.permissions || []).map((permission) =>
        normalizePermission(permission)
      );
    }
  }
  function handleNameInput(event: any) {
    showSuggestions = true;
    changeRoleName(event.target.value);
  }
  function selectSuggestion(name: string) {
    changeRoleName(name);
    showSuggestions = false;
  }
  function openSuggestions() {
    showSuggestions = true;
  }
  function closeSuggestions() {
    showSuggestions = false;
  }
  function updatePermissions(next: string[]) {
    permissions = next;
  }
  function handleSubmit() {
    if (!canSubmit()) return;
    const roleData = {
      role_name: roleName.trim(),
      permissions: permissions,
    };
    if (editingRoleId) {
      onRoleUpdate?.({
        role_id: editingRoleId,
        ...roleData,
      });
    } else {
      onRoleCreate?.(roleData);
    }
  }
  function handleReset() {
    roleName = "";
    editingRoleId = "";
    permissions = [];
  }
  $: suggestions = () => {
    const query = roleName.trim().toLowerCase();
    return (roles || [])
      .map((role) => role.roleName)
      .filter((name) => name.toLowerCase().includes(query));
  };
  $: canSubmit = () => {
    return roleName.trim() !== "" && permissions.length > 0;
  };

  let roleName = "";
  let editingRoleId = "";
  let permissions = NO_PERMISSIONS;
  let showSuggestions = false;
  let contentClassName = "space-y-6";
</script>

<Card className={`w-full max-w-4xl ${className || ""}`}
  ><CardHeader
    ><CardTitle>
      {#if editingRoleId}
        {`Edit Role: ${roleName}`}
      {:else}
        Create New Role
      {/if}</CardTitle
    ><CardDescription>
      {#if editingRoleId}
        Update permissions for this existing role
      {:else}
        Define a new role with specific permissions
      {/if}</CardDescription
    ></CardHeader
  ><CardContent className={contentClassName}
    ><div class="space-y-2" data-omnibase="">
      <Label for="role-name">Role Name</Label>
      <div class="relative" data-omnibase="">
        <Input
          id="role-name"
          type="text"
          autoComplete="off"
          placeholder="Enter role name (e.g., admin, developer, viewer)"
          value={roleName}
          onInput={(event) => handleNameInput(event)}
          onFocus={(event) => openSuggestions()}
          onBlur={(event) => closeSuggestions()}
        />
        {#if showSuggestions && suggestions().length > 0}
          <div
            class="absolute top-full z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-lg"
            data-omnibase=""
          >
            {#each suggestions() as suggestion (suggestion)}
              <button
                type="button"
                class="w-full px-4 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                data-omnibase=""
                on:mousedown={(event) => {
                  event.preventDefault();
                }}
                on:click={(event) => {
                  selectSuggestion(suggestion);
                }}>{suggestion}</button
              >
            {/each}
          </div>
        {/if}
      </div>
      {#if editingRoleId !== ""}
        <p class="text-xs text-amber-600 dark:text-amber-400" data-omnibase="">
          Editing existing role - changes will update all users with this role
        </p>
      {/if}
    </div>
    <hr class="border-border" data-omnibase="" />
    <div class="space-y-4" data-omnibase="">
      <p class="text-sm leading-none font-medium" data-omnibase="">
        Permissions
      </p>
      <PermissionsSelectorTree
        {definitions}
        {namespaceMap}
        value={permissions}
        onChange={(next) => updatePermissions(next)}
      />
    </div>
    <hr class="border-border" data-omnibase="" />
    <div class="flex justify-end space-x-3" data-omnibase="">
      <Button variant="outline" onClick={(event) => handleReset()}>
        Reset
      </Button><Button
        disabled={!canSubmit()}
        onClick={(event) => handleSubmit()}
      >
        {#if editingRoleId}
          Update Role
        {:else}
          Create Role
        {/if}</Button
      >
    </div></CardContent
  ></Card
>