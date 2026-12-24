<script context="module" lang="ts">
  export interface CardContentProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardContentProps["className"] = undefined;
</script>

<div
  data-slot="card-content"
  data-omnibase=""
  class={`px-6 ${className || ""}`}
>
  <slot />
</div>