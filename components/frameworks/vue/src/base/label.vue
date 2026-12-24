<template>
  <label
    data-slot="label"
    data-omnibase=""
    :id="id"
    :for="htmlFor"
    :class="`flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 ${className}`"
    ><slot
  /></label>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export interface LabelProps {
  className?: string;
  htmlFor?: string;
  id?: string;
  children?: any;
}

export default defineComponent({
  name: "label",

  props: ["id", "htmlFor", "className"],
});
</script>