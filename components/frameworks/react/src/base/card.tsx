import * as React from "react";

export type CardSize = "default" | "sm";
export interface CardProps {
  /** Heading shown in the card header */
  title?: string;
  /** Muted text below the title */
  description?: string;
  /** Card density, `sm` uses tighter spacing */
  size?: CardSize;
  /** Additional CSS classes */
  className?: string;
  children?: any;
}

function Card(props: CardProps) {
  return (
    <div
      className={`card ${props.className || ""}`}
      data-size={props.size || "default"}
    >
      {props.title || props.description ? (
        <header>
          {props.title ? <h2>{props.title}</h2> : null}
          {props.description ? <p>{props.description}</p> : null}
        </header>
      ) : null}
      <section>{props.children}</section>
    </div>
  );
}

export default Card;
