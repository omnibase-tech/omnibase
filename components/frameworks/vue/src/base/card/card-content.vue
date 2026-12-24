<template>
  <div
    data-slot="card-content"
    data-omnibase=""
    :class="`px-6 ${className || ''}`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CardContentProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card-content",

  props: ["className"],
});
</script>