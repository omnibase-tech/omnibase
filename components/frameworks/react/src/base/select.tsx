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
  className?: string;
  onChange?: (value: string) => void;
}

function Select(props: SelectProps) {
  function handleChange(event: any) {
    const next: string = event.target.value;
    event.target.value = props.value ?? "";
    props.onChange?.(next);
  }

  return (
    <select
      data-omnibase=""
      className={`select ${props.className || ""}`}
      id={props.id}
      name={props.name}
      disabled={props.disabled}
      value={props.value ?? ""}
      onChange={(event) => handleChange(event)}
    >
      {props.placeholder ? (
        <option value="" data-omnibase="" disabled>
          {props.placeholder}
        </option>
      ) : null}
      {props.options?.map((option) => (
        <option
          data-omnibase=""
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
