<template>
  <select
    data-omnibase=""
    :class="`select ${className || ''}`"
    :id="id"
    :name="name"
    :disabled="disabled"
    :value="value ?? ''"
    @change="async (event) => handleChange(event)"
  >
    <template v-if="placeholder">
      <option value="" data-omnibase="" :disabled="true">
        {{ placeholder }}
      </option>
    </template>

    <template :key="option.value" v-for="(option, index) in options">
      <option
        data-omnibase=""
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </option>
    </template>
  </select>
</template>

<script lang="ts">
import { defineComponent } from "vue";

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

export default defineComponent({
  name: "select",

  props: [
    "value",
    "onChange",
    "className",
    "id",
    "name",
    "disabled",
    "placeholder",
    "options",
  ],

  methods: {
    handleChange(event: any) {
      const next: string = event.target.value;
      event.target.value = this.value ?? "";
      this.onChange?.(next);
    },
  },
});
</script>