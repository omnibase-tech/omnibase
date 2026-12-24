<template>
  <Card :className="`w-full max-w-2xl ${className || ''}`"
    ><CardHeader
      ><CardTitle>Invite User</CardTitle
      ><CardDescription>
        Send an invitation to a new user to join your organization
      </CardDescription></CardHeader
    ><CardContent
      ><form
        class="space-y-6"
        data-omnibase=""
        @submit="async (event) => handleSubmit(event)"
      >
        <div class="space-y-2" data-omnibase="">
          <label class="label" for="email" data-omnibase="">
            Email Address </label
          ><input
            id="email"
            class="input"
            type="email"
            placeholder="colleague@company.com"
            data-omnibase=""
            :value="email"
            @input="async (event) => handleEmailInput(event)"
            :aria-invalid="emailInvalid"
          />
          <template v-if="emailInvalid">
            <p class="text-xs text-destructive" data-omnibase="">
              Please enter a valid email address
            </p>
          </template>
        </div>
        <div class="space-y-2" data-omnibase="">
          <label class="label" for="role" data-omnibase=""> Role </label
          ><Select
            id="role"
            placeholder="Select a role"
            :className="selectClassName"
            :options="roleOptions"
            :value="selectedRole"
            :onChange="(value) => (selectedRole = value)"
          ></Select>
          <p class="text-xs text-muted-foreground" data-omnibase="">
            The role determines what permissions the user will have
          </p>
        </div>
        <template v-if="error">
          <div
            class="p-3 rounded-md bg-destructive/10 border border-destructive/20"
            data-omnibase=""
          >
            <p class="text-sm text-destructive" data-omnibase="">{{ error }}</p>
          </div>
        </template>

        <div class="flex justify-end space-x-2" data-omnibase="">
          <Button
            type="button"
            variant="outline"
            :onClick="(event) => handleReset()"
            :disabled="isSubmitting"
          >
            Reset </Button
          ><Button type="submit" :disabled="!formValid || isSubmitting">
            <template v-if="isSubmitting"> Sending... </template>

            <template v-else> Send Invitation </template>
          </Button>
        </div>
      </form></CardContent
    ></Card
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

export default defineComponent({
  name: "user-invite",
  components: {
    Card: Card,
    CardHeader: CardHeader,
    CardTitle: CardTitle,
    CardDescription: CardDescription,
    CardContent: CardContent,
    Select: Select,
    Button: Button,
  },
  props: ["roles", "onInvite", "className"],

  data() {
    return {
      email: "",
      selectedRole: "",
      isSubmitting: false,
      error: "",
      selectClassName: "w-full",
    };
  },

  computed: {
    emailInvalid() {
      return this.email !== "" && !this.isValidEmail(this.email);
    },
    formValid() {
      return (
        this.email.trim() !== "" &&
        this.isValidEmail(this.email) &&
        this.selectedRole !== ""
      );
    },
    roleOptions() {
      if (this.roles.length === 0) {
        return [
          {
            value: "no-roles",
            label: "No roles available",
            disabled: true,
          },
        ];
      }
      return this.roles.map((role) => ({
        value: role,
        label: role,
      }));
    },
  },

  methods: {
    isValidEmail(email: string) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    },
    handleSubmit: async function handleSubmit(event: any) {
      event.preventDefault();
      this.error = "";
      if (!this.formValid) {
        this.error = "Please fill in all fields with valid data";
        return;
      }
      this.isSubmitting = true;
      try {
        const inviteData: UserInviteData = {
          email: this.email.trim(),
          role: this.selectedRole,
          inviteUrl: "",
        };
        await this.onInvite?.(inviteData);
        this.email = "";
        this.selectedRole = "";
      } catch (err) {
        this.error =
          err instanceof Error ? err.message : "Failed to send invitation";
      } finally {
        this.isSubmitting = false;
      }
    },
    handleEmailInput(event: any) {
      this.email = event.target.value;
    },
    handleReset() {
      this.email = "";
      this.selectedRole = "";
      this.error = "";
    },
  },
});
</script>