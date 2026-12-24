"use client";
import * as React from "react";

export interface PopoverProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
  /** Classes for the popover panel */
  className?: string;
  children?: any;
}

// Controlled popover panel. Put it next to its trigger inside an element with
// `relative`, and toggle `open` from the trigger. Clicking outside calls
// onOpenChange(false).

function Popover(props: PopoverProps) {
  function close() {
    props.onOpenChange?.(false);
  }

  function alignClass() {
    if (props.align === "end") return "right-0";
    if (props.align === "center") return "left-1/2 -translate-x-1/2";
    return "left-0";
  }

  return (
    <>
      {!!props.open ? (
        <>
          <div className="contents" data-omnibase="">
            <div
              className="fixed inset-0 z-40"
              data-omnibase=""
              onClick={(event) => close()}
            />
            <div
              data-slot="popover-content"
              data-omnibase=""
              className={`bg-popover text-popover-foreground absolute top-full z-50 mt-1 w-72 rounded-md border p-4 shadow-md outline-hidden ${alignClass()} ${
                props.className || ""
              }`}
            >
              <>{props.children}</>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}

export default Popover;
