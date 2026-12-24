<template>
  <input
    data-slot="input"
    data-omnibase=""
    :type="type"
    :id="id"
    :name="name"
    :value="value"
    :placeholder="placeholder"
    :autoComplete="autoComplete"
    :disabled="disabled"
    :required="required"
    :readOnly="readOnly"
    :aria-invalid="ariaInvalid"
    @input="async (event) => onInput?.(event)"
    @change="async (event) => onChange?.(event)"
    @focus="async (event) => onFocus?.(event)"
    @blur="async (event) => onBlur?.(event)"
    :class="`file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-sm border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive ${className}`"
  />
</template>

<script lang="ts">
import { defineComponent } from "vue";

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

export default defineComponent({
  name: "input",

  props: [
    "type",
    "id",
    "name",
    "value",
    "placeholder",
    "autoComplete",
    "disabled",
    "required",
    "readOnly",
    "ariaInvalid",
    "onInput",
    "onChange",
    "onFocus",
    "onBlur",
    "className",
  ],
});
</script>