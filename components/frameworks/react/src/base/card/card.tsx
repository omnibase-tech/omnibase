import * as React from "react";

export interface CardProps {
  className?: string;
  children?: any;
}

function Card(props: CardProps) {
  return (
    <div
      data-slot="card"
      data-omnibase=""
      className={`bg-card text-card-foreground flex flex-col gap-6 rounded-sm border py-6 ${
        props.className || ""
      }`}
    >
      <>{props.children}</>
    </div>
  );
}

export default Card;
