<template>
  <Card :className="`w-full max-w-4xl ${className || ''}`"
    ><CardHeader
      ><CardTitle>
        <template v-if="editingRoleId">
          {{ `Edit Role: ${roleName}` }}
        </template>

        <template v-else> Create New Role </template> </CardTitle
      ><CardDescription>
        <template v-if="editingRoleId">
          Update permissions for this existing role
        </template>

        <template v-else>
          Define a new role with specific permissions
        </template>
      </CardDescription></CardHeader
    ><CardContent :className="contentClassName"
      ><div class="space-y-2" data-omnibase="">
        <Label for="role-name">Role Name</Label>
        <div class="relative" data-omnibase="">
          <Input
            id="role-name"
            type="text"
            autoComplete="off"
            placeholder="Enter role name (e.g., admin, developer, viewer)"
            :value="roleName"
            :onInput="(event) => handleNameInput(event)"
            :onFocus="(event) => openSuggestions()"
            :onBlur="(event) => closeSuggestions()"
          ></Input>
          <template v-if="showSuggestions && suggestions.length > 0">
            <div
              class="absolute top-full z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-lg"
              data-omnibase=""
            >
              <template
                :key="suggestion"
                v-for="(suggestion, index) in suggestions"
              >
                <button
                  type="button"
                  class="w-full px-4 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                  data-omnibase=""
                  @mousedown="async (event) => event.preventDefault()"
                  @click="async (event) => selectSuggestion(suggestion)"
                >
                  {{ suggestion }}
                </button>
              </template>
            </div>
          </template>
        </div>
        <template v-if="editingRoleId !== ''">
          <p
            class="text-xs text-amber-600 dark:text-amber-400"
            data-omnibase=""
          >
            Editing existing role - changes will update all users with this role
          </p>
        </template>
      </div>
      <hr class="border-border" data-omnibase="" />
      <div class="space-y-4" data-omnibase="">
        <p class="text-sm leading-none font-medium" data-omnibase="">
          Permissions
        </p>
        <PermissionsSelectorTree
          :definitions="definitions"
          :namespaceMap="namespaceMap"
          :value="permissions"
          :onChange="(next) => updatePermissions(next)"
        ></PermissionsSelectorTree>
      </div>
      <hr class="border-border" data-omnibase="" />
      <div class="flex justify-end space-x-3" data-omnibase="">
        <Button variant="outline" :onClick="(event) => handleReset()">
          Reset </Button
        ><Button :disabled="!canSubmit" :onClick="(event) => handleSubmit()">
          <template v-if="editingRoleId"> Update Role </template>

          <template v-else> Create Role </template>
        </Button>
      </div></CardContent
    ></Card
  >
</template>

<script lang="ts">
import { defineComponent } from "vue";

import type {
  NamespaceDefinitionResponse as NamespaceDefinition,
  ListRolesByTenantRow as Role,
} from "@omnibase/sdk";
import Button from "../base/button.vue";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../base/card";
import Input from "../base/input.vue";
import Label from "../base/label.vue";
import PermissionsSelectorTree from "./permissions-selector-tree.vue";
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

export default defineComponent({
  name: "role-creator",
  components: {
    Card: Card,
    CardHeader: CardHeader,
    CardTitle: CardTitle,
    CardDescription: CardDescription,
    CardContent: CardContent,
    Label: Label,
    Input: Input,
    PermissionsSelectorTree: PermissionsSelectorTree,
    Button: Button,
  },
  props: [
    "roles",
    "onRoleUpdate",
    "onRoleCreate",
    "className",
    "definitions",
    "namespaceMap",
  ],

  data() {
    return {
      roleName: "",
      editingRoleId: "",
      permissions: NO_PERMISSIONS,
      showSuggestions: false,
      contentClassName: "space-y-6",
    };
  },

  computed: {
    suggestions() {
      const query = this.roleName.trim().toLowerCase();
      return (this.roles || [])
        .map((role) => role.roleName)
        .filter((name) => name.toLowerCase().includes(query));
    },
    canSubmit() {
      return this.roleName.trim() !== "" && this.permissions.length > 0;
    },
  },

  methods: {
    changeRoleName(name: string) {
      this.roleName = name;
      const existing = (this.roles || []).find(
        (role) => role.roleName.toLowerCase() === name.trim().toLowerCase()
      );
      this.editingRoleId = existing ? existing.id : "";
      if (existing) {
        this.permissions = (existing.permissions || []).map((permission) =>
          normalizePermission(permission)
        );
      }
    },
    handleNameInput(event: any) {
      this.showSuggestions = true;
      this.changeRoleName(event.target.value);
    },
    selectSuggestion(name: string) {
      this.changeRoleName(name);
      this.showSuggestions = false;
    },
    openSuggestions() {
      this.showSuggestions = true;
    },
    closeSuggestions() {
      this.showSuggestions = false;
    },
    updatePermissions(next: string[]) {
      this.permissions = next;
    },
    handleSubmit() {
      if (!this.canSubmit) return;
      const roleData = {
        role_name: this.roleName.trim(),
        permissions: this.permissions,
      };
      if (this.editingRoleId) {
        this.onRoleUpdate?.({
          role_id: this.editingRoleId,
          ...roleData,
        });
      } else {
        this.onRoleCreate?.(roleData);
      }
    },
    handleReset() {
      this.roleName = "";
      this.editingRoleId = "";
      this.permissions = [];
    },
  },
});
</script>