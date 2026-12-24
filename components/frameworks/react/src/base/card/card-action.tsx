import * as React from "react";

export interface CardActionProps {
  className?: string;
  children?: any;
}

function CardAction(props: CardActionProps) {
  return (
    <div
      data-slot="card-action"
      data-omnibase=""
      className={`col-start-2 row-span-2 row-start-1 self-start justify-self-end ${
        props.className || ""
      }`}
    >
      <>{props.children}</>
    </div>
  );
}

export default CardAction;
