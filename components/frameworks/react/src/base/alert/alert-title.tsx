import * as React from "react";

export interface AlertTitleProps {
  className?: string;
  children?: any;
}

function AlertTitle(props: AlertTitleProps) {
  return (
    <h5
      data-slot="alert-title"
      data-omnibase=""
      className={`mb-1 font-medium leading-none tracking-tight ${
        props.className || ""
      }`}
    >
      <>{props.children}</>
    </h5>
  );
}

export default AlertTitle;
