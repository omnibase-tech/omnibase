<template>
  <template v-if="!!open">
    <div class="contents" data-omnibase="">
      <div
        class="fixed inset-0 z-40"
        data-omnibase=""
        @click="async (event) => close()"
      ></div>
      <div
        data-slot="popover-content"
        data-omnibase=""
        :class="`bg-popover text-popover-foreground absolute top-full z-50 mt-1 w-72 rounded-md border p-4 shadow-md outline-hidden ${alignClass()} ${
          className || ''
        }`"
      >
        <slot />
      </div>
    </div>
  </template>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface PopoverProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
  /** Classes for the popover panel */
  className?: string;
  children?: any;
}

// Controlled popover panel. Put it next to its trigger inside an element with
// `relative`, and toggle `open` from the trigger. Clicking outside calls
// onOpenChange(false).

export default defineComponent({
  name: "popover",

  props: ["onOpenChange", "align", "open", "className"],

  methods: {
    close() {
      this.onOpenChange?.(false);
    },
    alignClass() {
      if (this.align === "end") return "right-0";
      if (this.align === "center") return "left-1/2 -translate-x-1/2";
      return "left-0";
    },
  },
});
</script>