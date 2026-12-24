<template>
  <Card :className="`w-full max-w-md mx-auto ${className || ''}`"
    ><CardHeader
      ><CardTitle>Organization Setup</CardTitle
      ><CardDescription>
        Choose how you want to get started with your organization.
      </CardDescription></CardHeader
    ><CardContent :className="contentClassName"
      ><div class="grid grid-cols-2 rounded-lg bg-muted p-1" data-omnibase="">
        <label
          data-omnibase=""
          :class="`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
            mode === 'create'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          } ${isLoading ? 'pointer-events-none opacity-50' : ''}`"
          ><input
            type="radio"
            name="mode"
            value="create"
            class="sr-only"
            data-omnibase=""
            :checked="mode === 'create'"
            @change="async (event) => selectCreate()"
            :disabled="isLoading"
          />{{ config?.createOrganizationText || "Create Organization" }}</label
        ><label
          data-omnibase=""
          :class="`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
            mode === 'join'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          } ${isLoading ? 'pointer-events-none opacity-50' : ''}`"
          ><input
            type="radio"
            name="mode"
            value="join"
            class="sr-only"
            data-omnibase=""
            :checked="mode === 'join'"
            @change="async (event) => selectJoin()"
            :disabled="isLoading"
          />{{ config?.joinOrganizationText || "Join Organization" }}</label
        >
      </div>
      <template v-if="mode === 'create'">
        <form
          class="space-y-4"
          data-omnibase=""
          @submit="async (e) => handleCreateSubmit(e)"
        >
          <div class="space-y-2" data-omnibase="">
            <Label for="organizationName">{{
              config?.createForm?.organizationName?.label || "Organization Name"
            }}</Label
            ><Input
              id="organizationName"
              name="organizationName"
              type="text"
              :placeholder="
                config?.createForm?.organizationName?.placeholder ||
                'Enter organization name'
              "
              :value="organizationName"
              :onInput="(e) => (organizationName = e.target.value)"
              :required="true"
              :disabled="isLoading"
            ></Input>
          </div>
          <div class="space-y-2" data-omnibase="">
            <Label for="billingEmail">{{
              config?.createForm?.billingEmail?.label || "Billing Email"
            }}</Label
            ><Input
              id="billingEmail"
              name="billingEmail"
              type="email"
              :placeholder="
                config?.createForm?.billingEmail?.placeholder ||
                'Enter billing email'
              "
              :value="billingEmail"
              :onInput="(e) => (billingEmail = e.target.value)"
              :required="true"
              :disabled="isLoading"
            ></Input>
          </div>
          <Button
            type="submit"
            :className="submitClassName"
            :disabled="isLoading"
          >
            <template v-if="isLoading"> Creating... </template>

            <template v-else> Create Organization </template>
          </Button>
        </form>
      </template>

      <template v-if="mode === 'join'">
        <form
          class="space-y-4"
          data-omnibase=""
          @submit="async (e) => handleJoinSubmit(e)"
        >
          <div class="space-y-2" data-omnibase="">
            <Label for="token">{{
              config?.joinForm?.token?.label || "Invitation Token"
            }}</Label
            ><Input
              id="token"
              name="token"
              type="text"
              :placeholder="
                config?.joinForm?.token?.placeholder || 'Enter invitation token'
              "
              :value="token"
              :onInput="(e) => (token = e.target.value)"
              :required="true"
              :disabled="isLoading"
            ></Input>
          </div>
          <Button
            type="submit"
            :className="submitClassName"
            :disabled="isLoading"
          >
            <template v-if="isLoading"> Joining... </template>

            <template v-else> Join Organization </template>
          </Button>
        </form>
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
import Input from "../base/input.vue";
import Label from "../base/label.vue";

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

export default defineComponent({
  name: "tenant-creator",
  components: {
    Card: Card,
    CardHeader: CardHeader,
    CardTitle: CardTitle,
    CardDescription: CardDescription,
    CardContent: CardContent,
    Label: Label,
    Input: Input,
    Button: Button,
  },
  props: ["config", "formActions", "className"],

  data() {
    return {
      mode: this.config?.joinForm?.token?.defaultValue
        ? "join"
        : this.config?.defaultMode || "create",
      isLoading: false,
      contentClassName: "space-y-6",
      submitClassName: "w-full",
      organizationName:
        this.config?.createForm?.organizationName?.defaultValue || "",
      billingEmail: this.config?.createForm?.billingEmail?.defaultValue || "",
      token: this.config?.joinForm?.token?.defaultValue || "",
    };
  },

  mounted() {
    const urlParams = new URLSearchParams(window.location.search);
    const inviteToken = urlParams.get("token");
    if (inviteToken) {
      this.token = inviteToken;
      this.mode = "join"; // Auto-switch to join mode when invite token is present
    }
  },

  methods: {
    selectCreate() {
      this.mode = "create";
    },
    selectJoin() {
      this.mode = "join";
    },
    handleCreateSubmit: async function handleCreateSubmit(e: any) {
      e.preventDefault();
      if (!this.formActions?.createOrganizationAction) return;
      this.isLoading = true;
      try {
        const formData = new FormData(e.target as HTMLFormElement);
        await this.formActions.createOrganizationAction(formData);
      } finally {
        this.isLoading = false;
      }
    },
    handleJoinSubmit: async function handleJoinSubmit(e: any) {
      e.preventDefault();
      if (!this.formActions?.joinOrganizationAction) return;
      this.isLoading = true;
      try {
        const formData = new FormData(e.target as HTMLFormElement);
        await this.formActions.joinOrganizationAction(formData);
      } finally {
        this.isLoading = false;
      }
    },
  },
});
</script>