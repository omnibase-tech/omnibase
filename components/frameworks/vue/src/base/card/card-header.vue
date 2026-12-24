<template>
  <div
    data-slot="card-header"
    data-omnibase=""
    :class="`@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6 ${
      className || ''
    }`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CardHeaderProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card-header",

  props: ["className"],
});
</script>