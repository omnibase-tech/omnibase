<template>
  <div
    data-slot="card-action"
    data-omnibase=""
    :class="`col-start-2 row-span-2 row-start-1 self-start justify-self-end ${
      className || ''
    }`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CardActionProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card-action",

  props: ["className"],
});
</script>