import * as React from "react";

export interface CardContentProps {
  className?: string;
  children?: any;
}

function CardContent(props: CardContentProps) {
  return (
    <div data-slot="card-content" className={`px-6 ${props.className || ""}`}>
      <>{props.children}</>
    </div>
  );
}

export default CardContent;
