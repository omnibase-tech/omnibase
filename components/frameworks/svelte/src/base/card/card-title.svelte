<script context="module" lang="ts">
  export interface CardTitleProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardTitleProps["className"] = undefined;
</script>

<div
  data-slot="card-title"
  data-omnibase=""
  class={`leading-none font-semibold ${className || ""}`}
>
  <slot />
</div>