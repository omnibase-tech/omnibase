<script context="module" lang="ts">
  export interface CardDescriptionProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardDescriptionProps["className"] = undefined;
</script>

<div
  data-slot="card-description"
  class={`text-muted-foreground text-sm ${className || ""}`}
>
  <slot />
</div>