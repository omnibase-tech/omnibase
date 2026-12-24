<script context="module" lang="ts">
  export interface PopoverProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    align?: "start" | "center" | "end";
    /** Classes for the popover panel */
    className?: string;
    children?: any;
  }

  // Controlled popover panel. Put it next to its trigger inside an element with
  // `relative`, and toggle `open` from the trigger. Clicking outside calls
  // onOpenChange(false).
</script>

<script lang="ts">
  export let onOpenChange: PopoverProps["onOpenChange"] = undefined;
  export let align: PopoverProps["align"] = undefined;
  export let open: PopoverProps["open"] = undefined;
  export let className: PopoverProps["className"] = undefined;

  function close() {
    onOpenChange?.(false);
  }
  function alignClass() {
    if (align === "end") return "right-0";
    if (align === "center") return "left-1/2 -translate-x-1/2";
    return "left-0";
  }
</script>

{#if !!open}
  <div class="contents" data-omnibase="">
    <div
      class="fixed inset-0 z-40"
      data-omnibase=""
      on:click={(event) => {
        close();
      }}
    />
    <div
      data-slot="popover-content"
      data-omnibase=""
      class={`bg-popover text-popover-foreground absolute top-full z-50 mt-1 w-72 rounded-md border p-4 shadow-md outline-hidden ${alignClass()} ${
        className || ""
      }`}
    >
      <slot />
    </div>
  </div>
{/if}