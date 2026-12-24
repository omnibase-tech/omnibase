<script context="module" lang="ts">
  export interface CollapsibleTriggerProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CollapsibleTriggerProps["className"] = undefined;
</script>

<summary
  data-slot="collapsible-trigger"
  data-omnibase=""
  class={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${
    className || ""
  }`}><slot /></summary
>