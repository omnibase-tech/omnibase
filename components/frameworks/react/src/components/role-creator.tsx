"use client";
import * as React from "react";
import { useState } from "react";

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

import type {
  NamespaceDefinitionResponse as NamespaceDefinition,
  ListRolesByTenantRow as Role,
} from "@omnibase/sdk";
import Button from "../base/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../base/card";
import Input from "../base/input";
import Label from "../base/label";
import PermissionsSelectorTree from "./permissions-selector-tree";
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

function RoleCreator(props: RoleCreatorProps) {
  const [roleName, setRoleName] = useState(() => "");

  const [editingRoleId, setEditingRoleId] = useState(() => "");

  const [permissions, setPermissions] = useState(() => NO_PERMISSIONS);

  const [showSuggestions, setShowSuggestions] = useState(() => false);

  const [contentClassName, setContentClassName] = useState(() => "space-y-6");

  function suggestions() {
    const query = roleName.trim().toLowerCase();
    return (props.roles || [])
      .map((role) => role.roleName)
      .filter((name) => name.toLowerCase().includes(query));
  }

  function canSubmit() {
    return roleName.trim() !== "" && permissions.length > 0;
  }

  function changeRoleName(name: string) {
    setRoleName(name);
    const existing = (props.roles || []).find(
      (role) => role.roleName.toLowerCase() === name.trim().toLowerCase()
    );
    setEditingRoleId(existing ? existing.id : "");
    if (existing) {
      setPermissions(
        (existing.permissions || []).map((permission) =>
          normalizePermission(permission)
        )
      );
    }
  }

  function handleNameInput(event: any) {
    setShowSuggestions(true);
    changeRoleName(event.target.value);
  }

  function selectSuggestion(name: string) {
    changeRoleName(name);
    setShowSuggestions(false);
  }

  function openSuggestions() {
    setShowSuggestions(true);
  }

  function closeSuggestions() {
    setShowSuggestions(false);
  }

  function updatePermissions(next: string[]) {
    setPermissions(next);
  }

  function handleSubmit() {
    if (!canSubmit()) return;
    const roleData = {
      role_name: roleName.trim(),
      permissions: permissions,
    };
    if (editingRoleId) {
      props.onRoleUpdate?.({
        role_id: editingRoleId,
        ...roleData,
      });
    } else {
      props.onRoleCreate?.(roleData);
    }
  }

  function handleReset() {
    setRoleName("");
    setEditingRoleId("");
    setPermissions([]);
  }

  return (
    <Card className={`w-full max-w-4xl ${props.className || ""}`}>
      <CardHeader>
        <CardTitle>
          {editingRoleId ? (
            <>{`Edit Role: ${roleName}`}</>
          ) : (
            <>Create New Role</>
          )}
        </CardTitle>
        <CardDescription>
          {editingRoleId ? (
            <>Update permissions for this existing role</>
          ) : (
            <>Define a new role with specific permissions</>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className={contentClassName}>
        <div className="space-y-2" data-omnibase="">
          <Label htmlFor="role-name">Role Name</Label>
          <div className="relative" data-omnibase="">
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
            {showSuggestions && suggestions().length > 0 ? (
              <div
                className="absolute top-full z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-lg"
                data-omnibase=""
              >
                {suggestions()?.map((suggestion) => (
                  <button
                    type="button"
                    className="w-full px-4 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                    data-omnibase=""
                    key={suggestion}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => selectSuggestion(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {editingRoleId !== "" ? (
            <p
              className="text-xs text-amber-600 dark:text-amber-400"
              data-omnibase=""
            >
              Editing existing role - changes will update all users with this
              role
            </p>
          ) : null}
        </div>
        <hr className="border-border" data-omnibase="" />
        <div className="space-y-4" data-omnibase="">
          <p className="text-sm leading-none font-medium" data-omnibase="">
            Permissions
          </p>
          <PermissionsSelectorTree
            definitions={props.definitions}
            namespaceMap={props.namespaceMap}
            value={permissions}
            onChange={(next) => updatePermissions(next)}
          />
        </div>
        <hr className="border-border" data-omnibase="" />
        <div className="flex justify-end space-x-3" data-omnibase="">
          <Button variant="outline" onClick={(event) => handleReset()}>
            Reset
          </Button>
          <Button disabled={!canSubmit()} onClick={(event) => handleSubmit()}>
            {editingRoleId ? <>Update Role</> : <>Create Role</>}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default RoleCreator;
