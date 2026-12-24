<template>
  <div
    data-slot="card-footer"
    data-omnibase=""
    :class="`flex items-center px-6 [.border-t]:pt-6 ${className || ''}`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CardFooterProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card-footer",

  props: ["className"],
});
</script>