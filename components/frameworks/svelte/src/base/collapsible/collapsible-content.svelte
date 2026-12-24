<script context="module" lang="ts">
  export interface CollapsibleContentProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CollapsibleContentProps["className"] = undefined;
</script>

<div data-slot="collapsible-content" class={` ${className || ""}`}>
  <slot />
</div>