<template>
  <div
    data-slot="card-title"
    data-omnibase=""
    :class="`leading-none font-semibold ${className || ''}`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface CardTitleProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card-title",

  props: ["className"],
});
</script>