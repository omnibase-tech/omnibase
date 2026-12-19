"use client";
import * as React from "react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}
export interface SelectProps {
  options: SelectOption[];
  value?: string;
  name?: string;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
}

function Select(props: SelectProps) {
  return (
    <select
      className="select"
      id={props.id}
      name={props.name}
      disabled={props.disabled}
      value={props.value ?? ""}
      onChange={(event) => props.onChange?.(event.target.value)}
    >
      {props.placeholder ? (
        <option value="" disabled>
          {props.placeholder}
        </option>
      ) : null}
      {props.options?.map((option) => (
        <option
          key={option.value}
          value={option.value}
          disabled={option.disabled}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}

export default Select;
