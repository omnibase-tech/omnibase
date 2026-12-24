<script context="module" lang="ts">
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
</script>

<script lang="ts">
  import { onMount } from "svelte";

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

  export let config: TenantCreatorProps["config"] = undefined;
  export let formActions: TenantCreatorProps["formActions"] = undefined;
  export let className: TenantCreatorProps["className"] = undefined;

  function selectCreate() {
    mode = "create";
  }
  function selectJoin() {
    mode = "join";
  }
  async function handleCreateSubmit(e: any) {
    e.preventDefault();
    if (!formActions?.createOrganizationAction) return;
    isLoading = true;
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      await formActions.createOrganizationAction(formData);
    } finally {
      isLoading = false;
    }
  }
  async function handleJoinSubmit(e: any) {
    e.preventDefault();
    if (!formActions?.joinOrganizationAction) return;
    isLoading = true;
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      await formActions.joinOrganizationAction(formData);
    } finally {
      isLoading = false;
    }
  }

  let mode = config?.joinForm?.token?.defaultValue
    ? "join"
    : config?.defaultMode || "create";
  let isLoading = false;
  let contentClassName = "space-y-6";
  let submitClassName = "w-full";
  let organizationName =
    config?.createForm?.organizationName?.defaultValue || "";
  let billingEmail = config?.createForm?.billingEmail?.defaultValue || "";
  let token = config?.joinForm?.token?.defaultValue || "";

  onMount(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const inviteToken = urlParams.get("token");
    if (inviteToken) {
      token = inviteToken;
      mode = "join"; // Auto-switch to join mode when invite token is present
    }
  });
</script>

<Card className={`w-full max-w-md mx-auto ${className || ""}`}
  ><CardHeader
    ><CardTitle>Organization Setup</CardTitle><CardDescription>
      Choose how you want to get started with your organization.
    </CardDescription></CardHeader
  ><CardContent className={contentClassName}
    ><div class="grid grid-cols-2 rounded-lg bg-muted p-1" data-omnibase="">
      <label
        data-omnibase=""
        class={`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
          mode === "create"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        } ${isLoading ? "pointer-events-none opacity-50" : ""}`}
        ><input
          type="radio"
          name="mode"
          value="create"
          class="sr-only"
          data-omnibase=""
          checked={mode === "create"}
          on:change={(event) => {
            selectCreate();
          }}
          disabled={isLoading}
        />{config?.createOrganizationText || "Create Organization"}</label
      ><label
        data-omnibase=""
        class={`flex cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-all ${
          mode === "join"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        } ${isLoading ? "pointer-events-none opacity-50" : ""}`}
        ><input
          type="radio"
          name="mode"
          value="join"
          class="sr-only"
          data-omnibase=""
          checked={mode === "join"}
          on:change={(event) => {
            selectJoin();
          }}
          disabled={isLoading}
        />{config?.joinOrganizationText || "Join Organization"}</label
      >
    </div>
    {#if mode === "create"}
      <form
        class="space-y-4"
        data-omnibase=""
        on:submit={(e) => {
          handleCreateSubmit(e);
        }}
      >
        <div class="space-y-2" data-omnibase="">
          <Label for="organizationName"
            >{config?.createForm?.organizationName?.label ||
              "Organization Name"}</Label
          ><Input
            id="organizationName"
            name="organizationName"
            type="text"
            placeholder={config?.createForm?.organizationName?.placeholder ||
              "Enter organization name"}
            value={organizationName}
            onInput={(e) => (organizationName = e.target.value)}
            required={true}
            disabled={isLoading}
          />
        </div>
        <div class="space-y-2" data-omnibase="">
          <Label for="billingEmail"
            >{config?.createForm?.billingEmail?.label || "Billing Email"}</Label
          ><Input
            id="billingEmail"
            name="billingEmail"
            type="email"
            placeholder={config?.createForm?.billingEmail?.placeholder ||
              "Enter billing email"}
            value={billingEmail}
            onInput={(e) => (billingEmail = e.target.value)}
            required={true}
            disabled={isLoading}
          />
        </div>
        <Button type="submit" className={submitClassName} disabled={isLoading}>
          {#if isLoading}
            Creating...
          {:else}
            Create Organization
          {/if}</Button
        >
      </form>
    {/if}
    {#if mode === "join"}
      <form
        class="space-y-4"
        data-omnibase=""
        on:submit={(e) => {
          handleJoinSubmit(e);
        }}
      >
        <div class="space-y-2" data-omnibase="">
          <Label for="token"
            >{config?.joinForm?.token?.label || "Invitation Token"}</Label
          ><Input
            id="token"
            name="token"
            type="text"
            placeholder={config?.joinForm?.token?.placeholder ||
              "Enter invitation token"}
            value={token}
            onInput={(e) => (token = e.target.value)}
            required={true}
            disabled={isLoading}
          />
        </div>
        <Button type="submit" className={submitClassName} disabled={isLoading}>
          {#if isLoading}
            Joining...
          {:else}
            Join Organization
          {/if}</Button
        >
      </form>
    {/if}</CardContent
  ></Card
>