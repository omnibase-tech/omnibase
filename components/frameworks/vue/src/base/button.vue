<template>
  <button
    data-omnibase=""
    :class="`btn ${className || ''}`"
    :type="type || 'button'"
    :data-variant="variant || 'primary'"
    :data-size="size || 'default'"
    :disabled="disabled"
    @click="async (event) => onClick?.(event)"
  >
    <slot />
  </button>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "link"
  | "destructive";
export type ButtonSize =
  | "xs"
  | "sm"
  | "default"
  | "lg"
  | "icon"
  | "icon-xs"
  | "icon-sm"
  | "icon-lg";
export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  type?: "button" | "submit" | "reset";
  className?: string;
  disabled?: boolean;
  onClick?: (event: any) => void;
  children?: any;
}

export default defineComponent({
  name: "button",

  props: ["className", "type", "variant", "size", "disabled", "onClick"],
});
</script>