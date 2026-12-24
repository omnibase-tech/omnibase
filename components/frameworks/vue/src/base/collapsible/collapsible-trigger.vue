<template>
  <summary
    data-slot="collapsible-trigger"
    data-omnibase=""
    :class="`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${
      className || ''
    }`"
  >
    <slot />
  </summary>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CollapsibleTriggerProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "collapsible-trigger",

  props: ["className"],
});
</script>