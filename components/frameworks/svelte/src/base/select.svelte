<script context="module" lang="ts">
  export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
  }

  export interface SelectProps {
    options: SelectOption[];
    value?: string;
    name?: string;
    id?: string;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    onChange?: (value: string) => void;
  }
</script>

<script lang="ts">
  export let value: SelectProps["value"] = undefined;
  export let onChange: SelectProps["onChange"] = undefined;
  export let className: SelectProps["className"] = undefined;
  export let id: SelectProps["id"] = undefined;
  export let name: SelectProps["name"] = undefined;
  export let disabled: SelectProps["disabled"] = undefined;
  export let placeholder: SelectProps["placeholder"] = undefined;
  export let options: SelectProps["options"];

  function handleChange(event: any) {
    const next: string = event.target.value;
    event.target.value = value ?? "";
    onChange?.(next);
  }
</script>

<select
  data-omnibase=""
  class={`select ${className || ""}`}
  {id}
  {name}
  {disabled}
  value={value ?? ""}
  on:change={(event) => {
    handleChange(event);
  }}
>
  {#if placeholder}
    <option value="" data-omnibase="" disabled={true}>{placeholder}</option>
  {/if}
  {#each options as option (option.value)}
    <option data-omnibase="" value={option.value} disabled={option.disabled}
      >{option.label}</option
    >
  {/each}
</select>