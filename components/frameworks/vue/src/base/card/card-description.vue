<template>
  <div
    data-slot="card-description"
    data-omnibase=""
    :class="`text-muted-foreground text-sm ${className || ''}`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CardDescriptionProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card-description",

  props: ["className"],
});
</script>