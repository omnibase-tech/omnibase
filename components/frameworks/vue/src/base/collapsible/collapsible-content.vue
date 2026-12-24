<template>
  <div
    data-slot="collapsible-content"
    data-omnibase=""
    :class="` ${className || ''}`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CollapsibleContentProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "collapsible-content",

  props: ["className"],
});
</script>