<template>
  <div
    data-slot="alert-description"
    data-omnibase=""
    :class="`text-sm [&_p]:leading-relaxed ${className || ''}`"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface AlertDescriptionProps {
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "alert-description",

  props: ["className"],
});
</script>