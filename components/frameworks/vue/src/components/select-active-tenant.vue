<template>
  <Select
    :className="`mx-4 max-w-64 ${className || ''}`"
    :options="options"
    :value="currentTenantId"
    :placeholder="
      currentTenantId ? undefined : placeholder || 'Select tenant...'
    "
    :disabled="isLoading"
    :onChange="(value) => handleChange(value)"
  ></Select>
</template>

<script lang="ts">
import { defineComponent } from "vue";

import Select from "../base/select.vue";
const CREATE_TENANT_VALUE = "__create_tenant__";

export interface Tenant {
  id: string;
  name: string;
}
export interface SelectActiveTenantProps {
  /** Tenants available to the user */
  tenants: Tenant[];
  /** Currently active tenant ID */
  currentTenantId?: string;
  /** Form action called with `tenant_id` in the form data when the tenant changes */
  formAction?: (formData: FormData) => void | Promise<void>;
  /** Placeholder shown when no tenant is selected */
  placeholder?: string;
  /** Additional CSS classes */
  className?: string;
  /** Fired when the tenant selection changes */
  onTenantChange?: (tenantId: string) => void;
  /** Fired when the "create tenant" option is chosen. The option only shows when this is set */
  onCreateTenant?: () => void;
  /** Label for the create tenant option */
  createTenantLabel?: string;
}

export default defineComponent({
  name: "select-active-tenant",
  components: { Select: Select },
  props: [
    "tenants",
    "onCreateTenant",
    "createTenantLabel",
    "currentTenantId",
    "onTenantChange",
    "formAction",
    "className",
    "placeholder",
  ],

  data() {
    return { isLoading: false };
  },

  computed: {
    options() {
      const options = this.tenants.map((tenant) => ({
        value: tenant.id,
        label: tenant.name,
      }));
      if (this.onCreateTenant) {
        options.push({
          value: CREATE_TENANT_VALUE,
          label: this.createTenantLabel || "Create Tenant",
        });
      }
      return options;
    },
  },

  methods: {
    handleChange: async function handleChange(value: string) {
      if (value === CREATE_TENANT_VALUE) {
        this.onCreateTenant?.();
        return;
      }
      if (value === this.currentTenantId) return;
      this.isLoading = true;
      try {
        this.onTenantChange?.(value);
        if (this.formAction) {
          const formData = new FormData();
          formData.append("tenant_id", value);
          await this.formAction(formData);
        }
      } catch (error) {
        console.error("Failed to switch tenant:", error);
      } finally {
        this.isLoading = false;
      }
    },
  },
});
</script>