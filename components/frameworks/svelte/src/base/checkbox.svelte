<script context="module" lang="ts">
  export interface CheckboxProps {
    checked?: boolean;
    id?: string;
    name?: string;
    value?: string;
    label?: string;
    disabled?: boolean;
    required?: boolean;
    ariaInvalid?: boolean;
    className?: string;
    onCheckedChange?: (checked: boolean) => void;
  }
</script>

<script lang="ts">
  export let className: CheckboxProps["className"] = undefined;
  export let id: CheckboxProps["id"] = undefined;
  export let name: CheckboxProps["name"] = undefined;
  export let value: CheckboxProps["value"] = undefined;
  export let checked: CheckboxProps["checked"] = undefined;
  export let disabled: CheckboxProps["disabled"] = undefined;
  export let required: CheckboxProps["required"] = undefined;
  export let ariaInvalid: CheckboxProps["ariaInvalid"] = undefined;
  export let onCheckedChange: CheckboxProps["onCheckedChange"] = undefined;
  export let label: CheckboxProps["label"] = undefined;
</script>

<div class="flex gap-2 items-center" data-omnibase="">
  <span
    data-slot="checkbox"
    data-omnibase=""
    class={`relative inline-flex size-4 shrink-0 ${className || ""}`}
    ><input
      type="checkbox"
      class="peer border-input dark:bg-input/30 checked:bg-primary checked:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 cursor-pointer appearance-none rounded-sm border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
      data-omnibase=""
      {id}
      {name}
      {value}
      {checked}
      {disabled}
      {required}
      aria-invalid={ariaInvalid}
      on:change={(event) => {
        onCheckedChange?.(event.target.checked);
      }}
    /><svg
      data-slot="checkbox-indicator"
      class="text-primary-foreground pointer-events-none absolute inset-0 m-auto hidden size-3.5 peer-checked:block"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
      data-omnibase=""
      ><title data-omnibase="">checkmark</title><path
        d="M20 6 9 17l-5-5"
        data-omnibase=""
      /></svg
    ></span
  >
  {#if label}
    <span data-omnibase="" class={`${disabled ? "text-muted-foreground" : ""}`}
      >{label}</span
    >
  {/if}
</div>