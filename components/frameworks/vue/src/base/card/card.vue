<template>
  <div
    data-slot="card"
    data-omnibase=""
    :class="`bg-card text-card-foreground flex flex-col gap-6 rounded-sm border py-6 ${
      className || ''
    }`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CardProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card",

  props: ["className"],
});
</script>