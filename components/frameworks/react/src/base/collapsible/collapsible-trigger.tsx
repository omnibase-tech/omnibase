import * as React from "react";

export interface CollapsibleTriggerProps {
  className?: string;
  children?: any;
}

function CollapsibleTrigger(props: CollapsibleTriggerProps) {
  return (
    <summary
      data-slot="collapsible-trigger"
      data-omnibase=""
      className={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${
        props.className || ""
      }`}
    >
      <>{props.children}</>
    </summary>
  );
}

export default CollapsibleTrigger;
