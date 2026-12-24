import * as React from "react";

export interface CardDescriptionProps {
  className?: string;
  children?: any;
}

function CardDescription(props: CardDescriptionProps) {
  return (
    <div
      data-slot="card-description"
      data-omnibase=""
      className={`text-muted-foreground text-sm ${props.className || ""}`}
    >
      <>{props.children}</>
    </div>
  );
}

export default CardDescription;
