<script context="module" lang="ts">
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
</script>

<script lang="ts">
  import Popover from "./popover.svelte";
  const ENTRY_CLASSES = {
    option: "py-1.5 text-sm",
    group: "pt-2 pb-1 text-xs font-medium text-muted-foreground",
    subGroup:
      "py-1 pl-4 text-xs tracking-wider text-muted-foreground uppercase",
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

  export let options: ComboboxProps["options"];
  export let value: ComboboxProps["value"] = undefined;
  export let onSelectMultiple: ComboboxProps["onSelectMultiple"] = undefined;
  export let onChange: ComboboxProps["onChange"] = undefined;
  export let className: ComboboxProps["className"] = undefined;
  export let placeholder: ComboboxProps["placeholder"] = undefined;
  export let disabled: ComboboxProps["disabled"] = undefined;
  export let align: ComboboxProps["align"] = undefined;
  export let searchPlaceholder: ComboboxProps["searchPlaceholder"] = undefined;
  export let emptyText: ComboboxProps["emptyText"] = undefined;

  function openPanel() {
    query = "";
    activeKey = `option:${value || ""}`;
    open = true;
    // The panel only exists after the next render
    setTimeout(() => {
      searchRef?.focus();
      scrollToActive();
    });
  }
  function closePanel() {
    open = false;
  }
  function togglePanel() {
    if (open) {
      closePanel();
    } else {
      openPanel();
    }
  }
  function scrollToActive() {
    listRef?.querySelector('[data-active="true"]')?.scrollIntoView({
      block: "nearest",
    });
  }
  function handleSearch(event: any) {
    query = event.target.value;
    activeKey = "";
  }
  function activate(key: string) {
    activeKey = key;
  }
  function choose(entry: any) {
    if (entry.kind === "option") {
      onChange?.(entry.values[0]);
    } else {
      onSelectMultiple?.(entry.values);
    }
    open = false;
    triggerRef?.focus();
  }
  function moveActive(step: number) {
    const selectable = entries().filter((entry) => entry.selectable);
    if (selectable.length === 0) return;
    const current = selectable.findIndex((entry) => entry.active);
    const next = Math.min(Math.max(current + step, 0), selectable.length - 1);
    activeKey = selectable[next].key;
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
      open = false;
      triggerRef?.focus();
    }
  }
  $: isEmpty = () => {
    return (options || []).length === 0;
  };
  $: selectedLabel = () => {
    const selected = (options || []).find((option) => option.value === value);
    return selected ? selected.label : value || "";
  };
  $: entries = () => {
    return buildEntries(
      options,
      value || "",
      query,
      !!onSelectMultiple,
      activeKey
    );
  };

  let triggerRef;
  let searchRef;
  let listRef;

  let open = false;
  let query = "";
  let activeKey = "";
  let panelClassName = "w-full! min-w-56 p-0!";
</script>

<div data-omnibase="" class={`relative ${className || ""}`}>
  <button
    type="button"
    class="btn w-full min-w-0 justify-between font-normal"
    data-variant="outline"
    data-size="default"
    data-omnibase=""
    bind:this={triggerRef}
    aria-expanded={open}
    aria-label={selectedLabel()
      ? `${placeholder || "Selected"}: ${selectedLabel()}`
      : placeholder}
    disabled={disabled || isEmpty()}
    on:click={(event) => {
      togglePanel();
    }}
    ><span
      data-omnibase=""
      class={`truncate ${selectedLabel() ? "" : "text-muted-foreground"}`}
      >{selectedLabel() ||
        (isEmpty() ? "None" : placeholder || "Select...")}</span
    ><svg
      class="h-4 w-4 shrink-0 opacity-50"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      data-omnibase=""
      ><title data-omnibase="">toggle options icon</title><path
        d="m7 15 5 5 5-5"
        data-omnibase=""
      /><path d="m7 9 5-5 5 5" data-omnibase="" /></svg
    ></button
  ><Popover
    {open}
    {align}
    className={panelClassName}
    onOpenChange={(event) => closePanel()}
    ><input
      type="text"
      autoComplete="off"
      class="h-9 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
      data-omnibase=""
      bind:this={searchRef}
      placeholder={searchPlaceholder || "Search..."}
      aria-label={searchPlaceholder || "Search..."}
      value={query}
      on:input={(event) => {
        handleSearch(event);
      }}
      on:keydown={(event) => {
        handleKeyDown(event);
      }}
    />
    <div
      class="max-h-72 overflow-y-auto p-1"
      data-omnibase=""
      bind:this={listRef}
    >
      {#if entries().length === 0}
        <p class="py-6 text-center text-sm" data-omnibase="">
          {emptyText || "No results found."}
        </p>
      {/if}
      {#each entries() as entry (entry.key)}
        <button
          type="button"
          data-omnibase=""
          tabIndex={-1}
          disabled={!entry.selectable}
          data-active={entry.active ? "true" : "false"}
          class={`flex w-full items-center gap-2 rounded-sm px-2 text-left data-[active=true]:bg-accent data-[active=true]:text-accent-foreground ${entry.className}`}
          on:mousemove={(event) => {
            activate(entry.key);
          }}
          on:click={(event) => {
            choose(entry);
          }}
        >
          {#if entry.kind === "option"}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              data-omnibase=""
              class={`h-4 w-4 shrink-0 ${
                entry.selected ? "opacity-100" : "opacity-0"
              }`}><path d="M20 6 9 17l-5-5" data-omnibase="" /></svg
            >
          {/if}
          {#if entry.kind !== "option" && entry.selectable}
            <svg
              class="h-3 w-3 shrink-0 opacity-70"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              data-omnibase=""
              ><title data-omnibase="">Add all</title><path
                d="M5 12h14"
                data-omnibase=""
              /><path d="M12 5v14" data-omnibase="" /></svg
            >
          {/if}<span data-omnibase="">{entry.label}</span></button
        >
      {/each}
    </div></Popover
  >
</div>