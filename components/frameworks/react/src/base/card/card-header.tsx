import * as React from "react";

export interface CardHeaderProps {
  className?: string;
  children?: any;
}

function CardHeader(props: CardHeaderProps) {
  return (
    <div
      data-slot="card-header"
      data-omnibase=""
      className={`@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6 ${
        props.className || ""
      }`}
    >
      <>{props.children}</>
    </div>
  );
}

export default CardHeader;
