<template>
  <div :class="`card ${className || ''}`" :data-size="size || 'default'">
    <template v-if="title || description">
      <header>
        <template v-if="title">
          <h2>{{ title }}</h2>
        </template>

        <template v-if="description">
          <p>{{ description }}</p>
        </template>
      </header>
    </template>

    <section><slot /></section>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export type CardSize = "default" | "sm";
export interface CardProps {
  /** Heading shown in the card header */
  title?: string;
  /** Muted text below the title */
  description?: string;
  /** Card density, `sm` uses tighter spacing */
  size?: CardSize;
  /** Additional CSS classes */
  className?: string;
  children?: any;
}

export default defineComponent({
  name: "card",

  props: ["className", "size", "title", "description"],
});
</script>