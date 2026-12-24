<template>
  <details
    data-slot="collapsible"
    data-omnibase=""
    :open="open"
    @toggle="async (event) => handleToggle(event)"
    :class="className || ''"
  >
    <slot />
  </details>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CollapsibleProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children?: any;
}

// Built on the native <details> element: no JavaScript needed to toggle.

export default defineComponent({
  name: "collapsible",

  props: ["onOpenChange", "open", "className"],

  methods: {
    handleToggle(event: any) {
      // React also calls this when a nested collapsible toggles
      if (event.target !== event.currentTarget) return;
      this.onOpenChange?.(event.target.open);
    },
  },
});
</script>