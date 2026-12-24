<template>
  <Card :className="`w-full max-w-6xl ${className || ''}`"
    ><CardHeader
      ><CardTitle>Team Members</CardTitle
      ><CardDescription>{{ description }}</CardDescription></CardHeader
    ><CardContent
      ><div class="mb-6" data-omnibase="">
        <label class="label sr-only" for="search" data-omnibase="">
          Search users
        </label>
        <div class="relative" data-omnibase="">
          <svg
            class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            data-omnibase=""
          >
            <title data-omnibase="">search icon</title>
            <path d="m21 21-4.34-4.34" data-omnibase=""></path>
            <circle cx="11" cy="11" r="8" data-omnibase=""></circle></svg
          ><input
            id="search"
            class="input pl-10"
            type="text"
            placeholder="Search by name, email, or role..."
            data-omnibase=""
            :value="searchQuery"
            @input="async (event) => handleSearchInput(event)"
          />
        </div>
        <p class="mt-2 text-xs text-muted-foreground" data-omnibase="">
          Showing {{ filteredUsers.length }} of {{ users.length }} users
        </p>
      </div>
      <template v-if="filteredUsers.length > 0">
        <div class="overflow-hidden rounded-lg border" data-omnibase="">
          <div class="table-container" data-omnibase="">
            <table class="table" data-omnibase="">
              <thead data-omnibase="">
                <tr data-omnibase="">
                  <th class="w-75" data-omnibase="">User</th>
                  <th data-omnibase="">Email</th>
                  <th class="w-45" data-omnibase="">Role</th>
                  <template v-if="canRemove">
                    <th class="w-25 text-right" data-omnibase="">Actions</th>
                  </template>
                </tr>
              </thead>
              <tbody data-omnibase="">
                <template
                  :key="user.userId"
                  v-for="(user, index) in filteredUsers"
                >
                  <tr data-omnibase="">
                    <td class="font-medium" data-omnibase="">
                      <div class="flex items-center gap-3" data-omnibase="">
                        <span class="avatar" data-omnibase=""
                          ><span data-omnibase="">{{
                            getInitials(user.firstName, user.lastName)
                          }}</span></span
                        >
                        <div data-omnibase="">
                          <div class="font-medium" data-omnibase="">
                            {{ `${user.firstName} ${user.lastName}` }}
                          </div>
                          <div
                            class="text-xs text-muted-foreground md:hidden"
                            data-omnibase=""
                          >
                            {{ user.email }}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td class="hidden md:table-cell" data-omnibase="">
                      {{ user.email }}
                    </td>
                    <td data-omnibase="">
                      <template v-if="canEditRoles">
                        <Select
                          :className="selectClassName"
                          :options="roleOptions"
                          :value="user.role"
                          :disabled="isRowUpdating(user.userId)"
                          :onChange="
                            (newRole) => handleRoleUpdate(user.userId, newRole)
                          "
                        ></Select>
                      </template>

                      <template v-else>
                        <span
                          class="text-sm font-medium capitalize"
                          data-omnibase=""
                          >{{ user.role }}</span
                        >
                      </template>
                    </td>
                    <template v-if="canRemove">
                      <td class="text-right" data-omnibase="">
                        <Button
                          variant="ghost"
                          size="icon"
                          :onClick="(event) => handleRemoveUser(user.userId)"
                          :disabled="isRowUpdating(user.userId)"
                          ><svg
                            class="size-4"
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            data-omnibase=""
                          >
                            <title data-omnibase="">remove user icon</title>
                            <path
                              d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
                              data-omnibase=""
                            ></path>
                            <circle
                              cx="9"
                              cy="7"
                              r="4"
                              data-omnibase=""
                            ></circle>
                            <line
                              x1="17"
                              x2="22"
                              y1="8"
                              y2="13"
                              data-omnibase=""
                            ></line>
                            <line
                              x1="22"
                              x2="17"
                              y1="8"
                              y2="13"
                              data-omnibase=""
                            ></line></svg
                          ><span class="sr-only" data-omnibase=""
                            >Remove user</span
                          ></Button
                        >
                      </td>
                    </template>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="rounded-lg border py-12 text-center" data-omnibase="">
          <p class="text-muted-foreground" data-omnibase="">
            <template v-if="searchQuery">
              No users found matching your search
            </template>

            <template v-else> No users in this organization yet </template>
          </p>
        </div>
      </template>
    </CardContent></Card
  >
</template>

<script lang="ts">
import { defineComponent } from "vue";

import Button from "../base/button.vue";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../base/card";
import Select from "../base/select.vue";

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

export default defineComponent({
  name: "user-viewer",
  components: {
    Card: Card,
    CardHeader: CardHeader,
    CardTitle: CardTitle,
    CardDescription: CardDescription,
    CardContent: CardContent,
    Select: Select,
    Button: Button,
  },
  props: [
    "canEditUsers",
    "onRoleUpdate",
    "onRemoveUser",
    "availableRoles",
    "users",
    "className",
  ],

  data() {
    return { searchQuery: "", isUpdating: {}, selectClassName: "w-full" };
  },

  computed: {
    description() {
      return this.canEditUsers
        ? "View and manage users in your organization"
        : "View users in your organization";
    },
    canEditRoles() {
      return Boolean(this.canEditUsers && this.onRoleUpdate);
    },
    canRemove() {
      return Boolean(this.canEditUsers && this.onRemoveUser);
    },
    roleOptions() {
      return this.availableRoles.map((role) => ({
        value: role,
        label: role,
      }));
    },
    filteredUsers() {
      if (!this.searchQuery.trim()) return this.users;
      const query = this.searchQuery.toLowerCase();
      return this.users.filter(
        (user) =>
          user.firstName.toLowerCase().includes(query) ||
          user.lastName.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query) ||
          user.role.toLowerCase().includes(query)
      );
    },
  },

  methods: {
    getInitials(firstName: string, lastName: string) {
      return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
    },
    handleSearchInput(event: any) {
      this.searchQuery = event.target.value;
    },
    isRowUpdating(userId: string) {
      return Boolean((this.isUpdating as any)[userId]);
    },
    setUpdating(userId: string, value: boolean) {
      this.isUpdating = {
        ...this.isUpdating,
        [userId]: value,
      };
    },
    handleRoleUpdate: async function handleRoleUpdate(
      userId: string,
      newRole: string
    ) {
      if (!this.onRoleUpdate) return;
      this.setUpdating(userId, true);
      try {
        await this.onRoleUpdate(userId, newRole);
      } catch (error) {
        console.error("Failed to update role:", error);
      } finally {
        this.setUpdating(userId, false);
      }
    },
    handleRemoveUser: async function handleRemoveUser(userId: string) {
      if (!this.onRemoveUser) return;
      const confirmed = (globalThis as any).confirm(
        "Are you sure you want to remove this user from the organization?"
      );
      if (!confirmed) return;
      this.setUpdating(userId, true);
      try {
        await this.onRemoveUser(userId);
      } catch (error) {
        console.error("Failed to remove user:", error);
      } finally {
        this.setUpdating(userId, false);
      }
    },
  },
});
</script>