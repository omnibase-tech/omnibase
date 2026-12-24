import * as React from "react";

export interface CardTitleProps {
  className?: string;
  children?: any;
}

function CardTitle(props: CardTitleProps) {
  return (
    <div
      data-slot="card-title"
      data-omnibase=""
      className={`leading-none font-semibold ${props.className || ""}`}
    >
      <>{props.children}</>
    </div>
  );
}

export default CardTitle;
