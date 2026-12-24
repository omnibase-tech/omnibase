<script context="module" lang="ts">
  export interface CardHeaderProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardHeaderProps["className"] = undefined;
</script>

<div
  data-slot="card-header"
  data-omnibase=""
  class={`@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6 ${
    className || ""
  }`}
>
  <slot />
</div>