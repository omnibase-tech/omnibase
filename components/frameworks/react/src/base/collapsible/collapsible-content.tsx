import * as React from "react";

export interface CollapsibleContentProps {
  className?: string;
  children?: any;
}

function CollapsibleContent(props: CollapsibleContentProps) {
  return (
    <div
      data-slot="collapsible-content"
      className={` ${props.className || ""}`}
    >
      <>{props.children}</>
    </div>
  );
}

export default CollapsibleContent;
