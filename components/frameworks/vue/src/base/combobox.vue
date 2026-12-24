<template>
  <div data-omnibase="" :class="`relative ${className || ''}`">
    <button
      type="button"
      class="btn w-full min-w-0 justify-between font-normal"
      data-variant="outline"
      data-size="default"
      data-omnibase=""
      ref="triggerRef"
      :aria-expanded="open"
      :aria-label="
        selectedLabel
          ? `${placeholder || 'Selected'}: ${selectedLabel}`
          : placeholder
      "
      :disabled="disabled || isEmpty"
      @click="async (event) => togglePanel()"
    >
      <span
        data-omnibase=""
        :class="`truncate ${selectedLabel ? '' : 'text-muted-foreground'}`"
        >{{
          selectedLabel || (isEmpty ? "None" : placeholder || "Select...")
        }}</span
      ><svg
        class="h-4 w-4 shrink-0 opacity-50"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        data-omnibase=""
      >
        <title data-omnibase="">toggle options icon</title>
        <path d="m7 15 5 5 5-5" data-omnibase=""></path>
        <path d="m7 9 5-5 5 5" data-omnibase=""></path>
      </svg></button
    ><Popover
      :open="open"
      :align="align"
      :className="panelClassName"
      :onOpenChange="(event) => closePanel()"
      ><input
        type="text"
        autoComplete="off"
        class="h-9 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
        data-omnibase=""
        ref="searchRef"
        :placeholder="searchPlaceholder || 'Search...'"
        :aria-label="searchPlaceholder || 'Search...'"
        :value="query"
        @input="async (event) => handleSearch(event)"
        @keydown="async (event) => handleKeyDown(event)"
      />
      <div class="max-h-72 overflow-y-auto p-1" data-omnibase="" ref="listRef">
        <template v-if="entries.length === 0">
          <p class="py-6 text-center text-sm" data-omnibase="">
            {{ emptyText || "No results found." }}
          </p>
        </template>

        <template :key="entry.key" v-for="(entry, index) in entries">
          <button
            type="button"
            data-omnibase=""
            :tabIndex="-1"
            :disabled="!entry.selectable"
            :data-active="entry.active ? 'true' : 'false'"
            :class="`flex w-full items-center gap-2 rounded-sm px-2 text-left data-[active=true]:bg-accent data-[active=true]:text-accent-foreground ${entry.className}`"
            @mousemove="async (event) => activate(entry.key)"
            @click="async (event) => choose(entry)"
          >
            <template v-if="entry.kind === 'option'">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
                data-omnibase=""
                :class="`h-4 w-4 shrink-0 ${
                  entry.selected ? 'opacity-100' : 'opacity-0'
                }`"
              >
                <path d="M20 6 9 17l-5-5" data-omnibase=""></path>
              </svg>
            </template>

            <template v-if="entry.kind !== 'option' && entry.selectable">
              <svg
                class="h-3 w-3 shrink-0 opacity-70"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                data-omnibase=""
              >
                <title data-omnibase="">Add all</title>
                <path d="M5 12h14" data-omnibase=""></path>
                <path d="M12 5v14" data-omnibase=""></path>
              </svg>
            </template>

            <span data-omnibase="">{{ entry.label }}</span>
          </button>
        </template>
      </div></Popover
    >
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

import Popover from "./popover.vue";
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

export default defineComponent({
  name: "combobox",
  components: { Popover: Popover },
  props: [
    "options",
    "value",
    "onSelectMultiple",
    "onChange",
    "className",
    "placeholder",
    "disabled",
    "align",
    "searchPlaceholder",
    "emptyText",
  ],

  data() {
    return {
      open: false,
      query: "",
      activeKey: "",
      panelClassName: "w-full! min-w-56 p-0!",
    };
  },

  computed: {
    isEmpty() {
      return (this.options || []).length === 0;
    },
    selectedLabel() {
      const selected = (this.options || []).find(
        (option) => option.value === this.value
      );
      return selected ? selected.label : this.value || "";
    },
    entries() {
      return buildEntries(
        this.options,
        this.value || "",
        this.query,
        !!this.onSelectMultiple,
        this.activeKey
      );
    },
  },

  methods: {
    openPanel() {
      this.query = "";
      this.activeKey = `option:${this.value || ""}`;
      this.open = true;
      // The panel only exists after the next render
      setTimeout(() => {
        this.$refs.searchRef?.focus();
        this.scrollToActive();
      });
    },
    closePanel() {
      this.open = false;
    },
    togglePanel() {
      if (this.open) {
        this.closePanel();
      } else {
        this.openPanel();
      }
    },
    scrollToActive() {
      this.$refs.listRef
        ?.querySelector('[data-active="true"]')
        ?.scrollIntoView({
          block: "nearest",
        });
    },
    handleSearch(event: any) {
      this.query = event.target.value;
      this.activeKey = "";
    },
    activate(key: string) {
      this.activeKey = key;
    },
    choose(entry: any) {
      if (entry.kind === "option") {
        this.onChange?.(entry.values[0]);
      } else {
        this.onSelectMultiple?.(entry.values);
      }
      this.open = false;
      this.$refs.triggerRef?.focus();
    },
    moveActive(step: number) {
      const selectable = this.entries.filter((entry) => entry.selectable);
      if (selectable.length === 0) return;
      const current = selectable.findIndex((entry) => entry.active);
      const next = Math.min(Math.max(current + step, 0), selectable.length - 1);
      this.activeKey = selectable[next].key;
      setTimeout(() => this.scrollToActive());
    },
    handleKeyDown(event: any) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        this.moveActive(event.key === "ArrowDown" ? 1 : -1);
      } else if (event.key === "Enter") {
        // Also keeps Enter from submitting a surrounding form
        event.preventDefault();
        const active = this.entries.find((entry) => entry.active);
        if (active) this.choose(active);
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.open = false;
        this.$refs.triggerRef?.focus();
      }
    },
  },
});
</script>