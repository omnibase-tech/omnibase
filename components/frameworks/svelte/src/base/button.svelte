<script context="module" lang="ts">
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
</script>

<script lang="ts">
  export let className: ButtonProps["className"] = undefined;
  export let type: ButtonProps["type"] = undefined;
  export let variant: ButtonProps["variant"] = undefined;
  export let size: ButtonProps["size"] = undefined;
  export let disabled: ButtonProps["disabled"] = undefined;
  export let onClick: ButtonProps["onClick"] = undefined;
</script>

<button
  data-omnibase=""
  class={`btn ${className || ""}`}
  type={type || "button"}
  data-variant={variant || "primary"}
  data-size={size || "default"}
  {disabled}
  on:click={(event) => {
    onClick?.(event);
  }}><slot /></button
>