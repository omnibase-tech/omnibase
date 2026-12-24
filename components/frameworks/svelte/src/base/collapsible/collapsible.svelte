<script context="module" lang="ts">
  export interface CollapsibleProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
    children?: any;
  }

  // Built on the native <details> element: no JavaScript needed to toggle.
</script>

<script lang="ts">
  export let onOpenChange: CollapsibleProps["onOpenChange"] = undefined;
  export let open: CollapsibleProps["open"] = undefined;
  export let className: CollapsibleProps["className"] = undefined;

  function handleToggle(event: any) {
    // React also calls this when a nested collapsible toggles
    if (event.target !== event.currentTarget) return;
    onOpenChange?.(event.target.open);
  }
</script>

<details
  data-slot="collapsible"
  data-omnibase=""
  {open}
  on:toggle={(event) => {
    handleToggle(event);
  }}
  class={className || ""}
>
  <slot />
</details>