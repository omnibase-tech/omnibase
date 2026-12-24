<script context="module" lang="ts">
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
</script>

<script lang="ts">
  import Button from "../base/button.svelte";
  import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
  } from "../base/card";
  import Select from "../base/select.svelte";

  export let roles: UserInviteProps["roles"];
  export let onInvite: UserInviteProps["onInvite"] = undefined;
  export let className: UserInviteProps["className"] = undefined;

  function isValidEmail(email: string) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
  async function handleSubmit(event: any) {
    event.preventDefault();
    error = "";
    if (!formValid()) {
      error = "Please fill in all fields with valid data";
      return;
    }
    isSubmitting = true;
    try {
      const inviteData: UserInviteData = {
        email: email.trim(),
        role: selectedRole,
        inviteUrl: "",
      };
      await onInvite?.(inviteData);
      email = "";
      selectedRole = "";
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to send invitation";
    } finally {
      isSubmitting = false;
    }
  }
  function handleEmailInput(event: any) {
    email = event.target.value;
  }
  function handleReset() {
    email = "";
    selectedRole = "";
    error = "";
  }
  $: emailInvalid = () => {
    return email !== "" && !isValidEmail(email);
  };
  $: formValid = () => {
    return email.trim() !== "" && isValidEmail(email) && selectedRole !== "";
  };
  $: roleOptions = () => {
    if (roles.length === 0) {
      return [
        {
          value: "no-roles",
          label: "No roles available",
          disabled: true,
        },
      ];
    }
    return roles.map((role) => ({
      value: role,
      label: role,
    }));
  };

  let email = "";
  let selectedRole = "";
  let isSubmitting = false;
  let error = "";
  let selectClassName = "w-full";
</script>

<Card className={`w-full max-w-2xl ${className || ""}`}
  ><CardHeader
    ><CardTitle>Invite User</CardTitle><CardDescription>
      Send an invitation to a new user to join your organization
    </CardDescription></CardHeader
  ><CardContent
    ><form
      class="space-y-6"
      data-omnibase=""
      on:submit={(event) => {
        handleSubmit(event);
      }}
    >
      <div class="space-y-2" data-omnibase="">
        <label class="label" for="email" data-omnibase="">
          Email Address
        </label><input
          id="email"
          class="input"
          type="email"
          placeholder="colleague@company.com"
          data-omnibase=""
          value={email}
          on:input={(event) => {
            handleEmailInput(event);
          }}
          aria-invalid={emailInvalid()}
        />
        {#if emailInvalid()}
          <p class="text-xs text-destructive" data-omnibase="">
            Please enter a valid email address
          </p>
        {/if}
      </div>
      <div class="space-y-2" data-omnibase="">
        <label class="label" for="role" data-omnibase=""> Role </label><Select
          id="role"
          placeholder="Select a role"
          className={selectClassName}
          options={roleOptions()}
          value={selectedRole}
          onChange={(value) => (selectedRole = value)}
        />
        <p class="text-xs text-muted-foreground" data-omnibase="">
          The role determines what permissions the user will have
        </p>
      </div>
      {#if error}
        <div
          class="p-3 rounded-md bg-destructive/10 border border-destructive/20"
          data-omnibase=""
        >
          <p class="text-sm text-destructive" data-omnibase="">{error}</p>
        </div>
      {/if}
      <div class="flex justify-end space-x-2" data-omnibase="">
        <Button
          type="button"
          variant="outline"
          onClick={(event) => handleReset()}
          disabled={isSubmitting}
        >
          Reset
        </Button><Button type="submit" disabled={!formValid() || isSubmitting}>
          {#if isSubmitting}
            Sending...
          {:else}
            Send Invitation
          {/if}</Button
        >
      </div>
    </form></CardContent
  ></Card
>