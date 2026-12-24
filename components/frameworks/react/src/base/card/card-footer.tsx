import * as React from "react";

export interface CardFooterProps {
  className?: string;
  children?: any;
}

function CardFooter(props: CardFooterProps) {
  return (
    <div
      data-slot="card-footer"
      data-omnibase=""
      className={`flex items-center px-6 [.border-t]:pt-6 ${
        props.className || ""
      }`}
    >
      <>{props.children}</>
    </div>
  );
}

export default CardFooter;
