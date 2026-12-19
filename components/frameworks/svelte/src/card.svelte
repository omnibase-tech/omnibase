<script context="module" lang="ts">
  export type CardSize = "default" | "sm";

  export interface CardProps {
    /** Heading shown in the card header */
    title?: string;
    /** Muted text below the title */
    description?: string;
    /** Card density, `sm` uses tighter spacing */
    size?: CardSize;
    /** Additional CSS classes */
    className?: string;
    children?: any;
  }
</script>

<script lang="ts">
  export let className: CardProps["className"] = undefined;
  export let size: CardProps["size"] = undefined;
  export let title: CardProps["title"] = undefined;
  export let description: CardProps["description"] = undefined;
</script>

<div class={`card ${className || ""}`} data-size={size || "default"}>
  {#if title || description}
    <header>
      {#if title}
        <h2>{title}</h2>
      {/if}
      {#if description}
        <p>{description}</p>
      {/if}
    </header>
  {/if}
  <section><slot /></section>
</div>