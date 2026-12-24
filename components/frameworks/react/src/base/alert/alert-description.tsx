import * as React from "react";

export interface AlertDescriptionProps {
  className?: string;
  children?: any;
}

function AlertDescription(props: AlertDescriptionProps) {
  return (
    <div
      data-slot="alert-description"
      className={`text-sm [&_p]:leading-relaxed ${props.className || ""}`}
    >
      <>{props.children}</>
    </div>
  );
}

export default AlertDescription;
