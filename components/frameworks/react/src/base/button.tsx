"use client";
import * as React from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "link"
  | "destructive";
export type ButtonSize =
  | "xs"
  | "sm"
  | "default"
  | "lg"
  | "icon"
  | "icon-xs"
  | "icon-sm"
  | "icon-lg";
export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  type?: "button" | "submit" | "reset";
  className?: string;
  disabled?: boolean;
  onClick?: (event: any) => void;
  children?: any;
}

function Button(props: ButtonProps) {
  return (
    <button
      data-omnibase=""
      className={`btn ${props.className || ""}`}
      type={props.type || "button"}
      data-variant={props.variant || "primary"}
      data-size={props.size || "default"}
      disabled={props.disabled}
      onClick={(event) => props.onClick?.(event)}
    >
      {props.children}
    </button>
  );
}

export default Button;
