<script context="module" lang="ts">
  export interface CardActionProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardActionProps["className"] = undefined;
</script>

<div
  data-slot="card-action"
  data-omnibase=""
  class={`col-start-2 row-span-2 row-start-1 self-start justify-self-end ${
    className || ""
  }`}
>
  <slot />
</div>