<template>
  <select
    class="select"
    :id="id"
    :name="name"
    :disabled="disabled"
    :value="value ?? ''"
    @change="async (event) => onChange?.(event.target.value)"
  >
    <template v-if="placeholder">
      <option value="" :disabled="true">{{ placeholder }}</option>
    </template>

    <template :key="option.value" v-for="(option, index) in options">
      <option :value="option.value" :disabled="option.disabled">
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
  onChange?: (value: string) => void;
}

export default defineComponent({
  name: "select",

  props: [
    "id",
    "name",
    "disabled",
    "value",
    "onChange",
    "placeholder",
    "options",
  ],
});
</script>