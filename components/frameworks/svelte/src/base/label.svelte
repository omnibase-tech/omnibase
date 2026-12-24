<script context="module" lang="ts">
  export interface LabelProps {
    className?: string;
    htmlFor?: string;
    id?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let id: LabelProps["id"] = undefined;
  export let htmlFor: LabelProps["htmlFor"] = undefined;
  export let className: LabelProps["className"] = undefined;
</script>

<label
  data-slot="label"
  data-omnibase=""
  {id}
  for={htmlFor}
  class={`flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 ${className}`}
  ><slot /></label
>