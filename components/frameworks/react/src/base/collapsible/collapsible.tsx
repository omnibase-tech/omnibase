"use client";
import * as React from "react";

export interface CollapsibleProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children?: any;
}

// Built on the native <details> element: no JavaScript needed to toggle.

function Collapsible(props: CollapsibleProps) {
  function handleToggle(event: any) {
    // React also calls this when a nested collapsible toggles
    if (event.target !== event.currentTarget) return;
    props.onOpenChange?.(event.target.open);
  }

  return (
    <details
      data-slot="collapsible"
      data-omnibase=""
      open={props.open}
      onToggle={(event) => handleToggle(event)}
      className={props.className || ""}
    >
      <>{props.children}</>
    </details>
  );
}

export default Collapsible;
