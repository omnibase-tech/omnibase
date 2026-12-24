<script context="module" lang="ts">
  export interface AlertDescriptionProps {
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: AlertDescriptionProps["className"] = undefined;
</script>

<div
  data-slot="alert-description"
  data-omnibase=""
  class={`text-sm [&_p]:leading-relaxed ${className || ""}`}
>
  <slot />
</div>