"use client";
import * as React from "react";
import { useState, useRef } from "react";

export interface ComboboxOption {
  value: string;
  label: string;
  group?: string | null;
  /** Only used together with `group` */
  subGroup?: string | null;
}
export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onChange?: (value: string) => void;
  /** Makes group headings clickable. Called with every value in the group */
  onSelectMultiple?: (values: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  /** Shown when the search has no matches */
  emptyText?: string;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  /** Classes for the element around the trigger */
  className?: string;
}
interface ComboboxEntry {
  key: string;
  kind: "option" | "group" | "subGroup";
  label: string;
  /** The value of the option, or every value in the group */
  values: string[];
  selected: boolean;
  selectable: boolean;
  active: boolean;
  className: string;
}

import Popover from "./popover";
const ENTRY_CLASSES = {
  option: "py-1.5 text-sm",
  group: "pt-2 pb-1 text-xs font-medium text-muted-foreground",
  subGroup: "py-1 pl-4 text-xs tracking-wider text-muted-foreground uppercase",
};
const uniqueNames = (names: (string | null | undefined)[]): string[] => [
  ...new Set(names.filter((name): name is string => !!name)),
];

// Flat list of everything the panel shows, headings included
// Flat list of everything the panel shows, headings included
const buildEntries = (
  options: ComboboxOption[],
  value: string,
  query: string,
  canSelectGroups: boolean,
  activeKey: string
): ComboboxEntry[] => {
  const all = options || [];
  const search = query.trim().toLowerCase();
  const matches = all.filter((option) =>
    option.label.toLowerCase().includes(search)
  );
  const entries: ComboboxEntry[] = [];
  const addOptions = (items: ComboboxOption[], indented: boolean) => {
    for (const item of items) {
      entries.push({
        key: `option:${item.value}`,
        kind: "option",
        label: item.label,
        values: [item.value],
        selected: item.value === value,
        selectable: true,
        active: false,
        className: `${ENTRY_CLASSES.option} ${indented ? "pl-6" : ""}`,
      });
    }
  };
  const addHeading = (
    kind: "group" | "subGroup",
    key: string,
    label: string,
    items: ComboboxOption[]
  ) => {
    entries.push({
      key: `${kind}:${key}`,
      kind,
      label,
      values: items.map((item) => item.value),
      selected: false,
      selectable: canSelectGroups,
      active: false,
      className: ENTRY_CLASSES[kind],
    });
  };
  addOptions(
    matches.filter((option) => !option.group),
    false
  );
  for (const group of uniqueNames(matches.map((option) => option.group))) {
    const inGroup = matches.filter((option) => option.group === group);
    // Headings add the whole group, even while the search hides part of it
    const allInGroup = all.filter((option) => option.group === group);
    addHeading("group", group, group, allInGroup);
    addOptions(
      inGroup.filter((option) => !option.subGroup),
      false
    );
    for (const subGroup of uniqueNames(
      inGroup.map((option) => option.subGroup)
    )) {
      addHeading(
        "subGroup",
        `${group}:${subGroup}`,
        subGroup,
        allInGroup.filter((option) => option.subGroup === subGroup)
      );
      addOptions(
        inGroup.filter((option) => option.subGroup === subGroup),
        true
      );
    }
  }
  const active =
    entries.find((entry) => entry.selectable && entry.key === activeKey) ||
    entries.find((entry) => entry.kind === "option");
  if (active) active.active = true;
  return entries;
};

// Button that opens a searchable list of options

function Combobox(props: ComboboxProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(() => false);

  const [query, setQuery] = useState(() => "");

  const [activeKey, setActiveKey] = useState(() => "");

  const [panelClassName, setPanelClassName] = useState(
    () => "w-full! min-w-56 p-0!"
  );

  function isEmpty() {
    return (props.options || []).length === 0;
  }

  function selectedLabel() {
    const selected = (props.options || []).find(
      (option) => option.value === props.value
    );
    return selected ? selected.label : props.value || "";
  }

  function entries() {
    return buildEntries(
      props.options,
      props.value || "",
      query,
      !!props.onSelectMultiple,
      activeKey
    );
  }

  function openPanel() {
    setQuery("");
    setActiveKey(`option:${props.value || ""}`);
    setOpen(true);
    // The panel only exists after the next render
    setTimeout(() => {
      searchRef.current?.focus();
      scrollToActive();
    });
  }

  function closePanel() {
    setOpen(false);
  }

  function togglePanel() {
    if (open) {
      closePanel();
    } else {
      openPanel();
    }
  }

  function scrollToActive() {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({
      block: "nearest",
    });
  }

  function handleSearch(event: any) {
    setQuery(event.target.value);
    setActiveKey("");
  }

  function activate(key: string) {
    setActiveKey(key);
  }

  function choose(entry: any) {
    if (entry.kind === "option") {
      props.onChange?.(entry.values[0]);
    } else {
      props.onSelectMultiple?.(entry.values);
    }
    setOpen(false);
    triggerRef.current?.focus();
  }

  function moveActive(step: number) {
    const selectable = entries().filter((entry) => entry.selectable);
    if (selectable.length === 0) return;
    const current = selectable.findIndex((entry) => entry.active);
    const next = Math.min(Math.max(current + step, 0), selectable.length - 1);
    setActiveKey(selectable[next].key);
    setTimeout(() => scrollToActive());
  }

  function handleKeyDown(event: any) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter") {
      // Also keeps Enter from submitting a surrounding form
      event.preventDefault();
      const active = entries().find((entry) => entry.active);
      if (active) choose(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  return (
    <div data-omnibase="" className={`relative ${props.className || ""}`}>
      <button
        type="button"
        className="btn w-full min-w-0 justify-between font-normal"
        data-variant="outline"
        data-size="default"
        data-omnibase=""
        ref={triggerRef}
        aria-expanded={open}
        aria-label={
          selectedLabel()
            ? `${props.placeholder || "Selected"}: ${selectedLabel()}`
            : props.placeholder
        }
        disabled={props.disabled || isEmpty()}
        onClick={(event) => togglePanel()}
      >
        <span
          data-omnibase=""
          className={`truncate ${
            selectedLabel() ? "" : "text-muted-foreground"
          }`}
        >
          {selectedLabel() ||
            (isEmpty() ? "None" : props.placeholder || "Select...")}
        </span>
        <svg
          className="h-4 w-4 shrink-0 opacity-50"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          data-omnibase=""
        >
          <title data-omnibase="">toggle options icon</title>
          <path d="m7 15 5 5 5-5" data-omnibase="" />
          <path d="m7 9 5-5 5 5" data-omnibase="" />
        </svg>
      </button>
      <Popover
        open={open}
        align={props.align}
        className={panelClassName}
        onOpenChange={(event) => closePanel()}
      >
        <input
          type="text"
          autoComplete="off"
          className="h-9 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
          data-omnibase=""
          ref={searchRef}
          placeholder={props.searchPlaceholder || "Search..."}
          aria-label={props.searchPlaceholder || "Search..."}
          value={query}
          onInput={(event) => handleSearch(event)}
          onKeyDown={(event) => handleKeyDown(event)}
        />
        <div
          className="max-h-72 overflow-y-auto p-1"
          data-omnibase=""
          ref={listRef}
        >
          {entries().length === 0 ? (
            <p className="py-6 text-center text-sm" data-omnibase="">
              {props.emptyText || "No results found."}
            </p>
          ) : null}
          {entries()?.map((entry) => (
            <button
              type="button"
              data-omnibase=""
              key={entry.key}
              tabIndex={-1}
              disabled={!entry.selectable}
              data-active={entry.active ? "true" : "false"}
              className={`flex w-full items-center gap-2 rounded-sm px-2 text-left data-[active=true]:bg-accent data-[active=true]:text-accent-foreground ${entry.className}`}
              onMouseMove={(event) => activate(entry.key)}
              onClick={(event) => choose(entry)}
            >
              {entry.kind === "option" ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                  data-omnibase=""
                  className={`h-4 w-4 shrink-0 ${
                    entry.selected ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <path d="M20 6 9 17l-5-5" data-omnibase="" />
                </svg>
              ) : null}
              {entry.kind !== "option" && entry.selectable ? (
                <svg
                  className="h-3 w-3 shrink-0 opacity-70"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  data-omnibase=""
                >
                  <title data-omnibase="">Add all</title>
                  <path d="M5 12h14" data-omnibase="" />
                  <path d="M12 5v14" data-omnibase="" />
                </svg>
              ) : null}
              <span data-omnibase="">{entry.label}</span>
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}

export default Combobox;
