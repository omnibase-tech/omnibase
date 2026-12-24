import * as React from "react";

export interface LabelProps {
  className?: string;
  htmlFor?: string;
  id?: string;
  children?: any;
}

function Label(props: LabelProps) {
  return (
    <label
      data-slot="label"
      data-omnibase=""
      id={props.id}
      htmlFor={props.htmlFor}
      className={`flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 ${props.className}`}
    >
      <>{props.children}</>
    </label>
  );
}

export default Label;
