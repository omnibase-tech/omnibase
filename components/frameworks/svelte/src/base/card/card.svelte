<script context="module" lang="ts">
  export interface CardProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardProps["className"] = undefined;
</script>

<div
  data-slot="card"
  data-omnibase=""
  class={`bg-card text-card-foreground flex flex-col gap-6 rounded-sm border py-6 ${
    className || ""
  }`}
>
  <slot />
</div>