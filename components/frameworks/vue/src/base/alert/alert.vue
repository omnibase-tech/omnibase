<template>
  <div
    role="alert"
    data-slot="alert"
    data-omnibase=""
    :class="`relative w-full rounded-lg border px-4 py-3 text-sm [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground [&>svg~*]:pl-7 ${variantClass()} ${
      className || ''
    }`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export type AlertVariant =
  | "default"
  | "destructive"
  | "warning"
  | "success"
  | "info";
export interface AlertProps {
  variant?: AlertVariant;
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "alert",

  props: ["variant", "className"],

  methods: {
    variantClass() {
      const variant = this.variant || "default";
      if (variant === "destructive") {
        return "border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive";
      }
      if (variant === "warning") {
        return "border-yellow-500/50 text-yellow-700 bg-yellow-50 dark:border-yellow-500 dark:text-yellow-200 dark:bg-yellow-950/20 [&>svg]:text-yellow-600 dark:[&>svg]:text-yellow-200";
      }
      if (variant === "success") {
        return "border-green-500/50 text-green-700 bg-green-50 dark:border-green-500 dark:text-green-200 dark:bg-green-950/20 [&>svg]:text-green-600 dark:[&>svg]:text-green-200";
      }
      if (variant === "info") {
        return "border-blue-500/50 text-blue-700 bg-blue-50 dark:border-blue-500 dark:text-blue-200 dark:bg-blue-950/20 [&>svg]:text-blue-600 dark:[&>svg]:text-blue-200";
      }
      return "bg-background text-foreground";
    },
  },
});
</script>