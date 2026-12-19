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
    onChange?: (value: string) => void;
  }
</script>

<script lang="ts">
  export let id: SelectProps["id"];
  export let name: SelectProps["name"];
  export let disabled: SelectProps["disabled"];
  export let value: SelectProps["value"];
  export let onChange: SelectProps["onChange"];
  export let placeholder: SelectProps["placeholder"];
  export let options: SelectProps["options"];
</script>

<select
  class="select"
  {id}
  {name}
  {disabled}
  value={value ?? ""}
  on:change={(event) => {
    onChange?.(event.target.value);
  }}
>
  {#if placeholder}
    <option value="" disabled={true}>{placeholder}</option>
  {/if}
  {#each options as option (option.value)}
    <option value={option.value} disabled={option.disabled}
      >{option.label}</option
    >
  {/each}
</select>