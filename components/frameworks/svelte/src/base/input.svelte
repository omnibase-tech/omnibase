<script context="module" lang="ts">
  export interface InputProps {
    className?: string;
    type?: string;
    id?: string;
    name?: string;
    value?: string;
    placeholder?: string;
    autoComplete?: string;
    disabled?: boolean;
    required?: boolean;
    readOnly?: boolean;
    ariaInvalid?: boolean;
    onInput?: (event: any) => void;
    onChange?: (event: any) => void;
    onFocus?: (event: any) => void;
    onBlur?: (event: any) => void;
  }
</script>

<script lang="ts">
  export let type: InputProps["type"] = undefined;
  export let id: InputProps["id"] = undefined;
  export let name: InputProps["name"] = undefined;
  export let value: InputProps["value"] = undefined;
  export let placeholder: InputProps["placeholder"] = undefined;
  export let autoComplete: InputProps["autoComplete"] = undefined;
  export let disabled: InputProps["disabled"] = undefined;
  export let required: InputProps["required"] = undefined;
  export let readOnly: InputProps["readOnly"] = undefined;
  export let ariaInvalid: InputProps["ariaInvalid"] = undefined;
  export let onInput: InputProps["onInput"] = undefined;
  export let onChange: InputProps["onChange"] = undefined;
  export let onFocus: InputProps["onFocus"] = undefined;
  export let onBlur: InputProps["onBlur"] = undefined;
  export let className: InputProps["className"] = undefined;
</script>

<input
  data-slot="input"
  data-omnibase=""
  {type}
  {id}
  {name}
  {value}
  {placeholder}
  {autoComplete}
  {disabled}
  {required}
  {readOnly}
  aria-invalid={ariaInvalid}
  on:input={(event) => {
    onInput?.(event);
  }}
  on:change={(event) => {
    onChange?.(event);
  }}
  on:focus={(event) => {
    onFocus?.(event);
  }}
  on:blur={(event) => {
    onBlur?.(event);
  }}
  class={`file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-sm border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive ${className}`}
/>