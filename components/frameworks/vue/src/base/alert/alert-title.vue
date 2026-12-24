<template>
  <h5
    data-slot="alert-title"
    data-omnibase=""
    :class="`mb-1 font-medium leading-none tracking-tight ${className || ''}`"
  >
    <slot />
  </h5>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface AlertTitleProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "alert-title",

  props: ["className"],
});
</script>