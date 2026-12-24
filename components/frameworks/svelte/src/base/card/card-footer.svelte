<script context="module" lang="ts">
  export interface CardFooterProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardFooterProps["className"] = undefined;
</script>

<div
  data-slot="card-footer"
  data-omnibase=""
  class={`flex items-center px-6 [.border-t]:pt-6 ${className || ""}`}
>
  <slot />
</div>