<script context="module" lang="ts">
  export interface AlertTitleProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: AlertTitleProps["className"] = undefined;
</script>

<h5
  data-slot="alert-title"
  data-omnibase=""
  class={`mb-1 font-medium leading-none tracking-tight ${className || ""}`}
>
  <slot />
</h5>