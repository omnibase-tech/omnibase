<script context="module" lang="ts">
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
</script>

<script lang="ts">
  import Select from "../base/select.svelte";
  const CREATE_TENANT_VALUE = "__create_tenant__";

  export let tenants: SelectActiveTenantProps["tenants"];
  export let onCreateTenant: SelectActiveTenantProps["onCreateTenant"] =
    undefined;
  export let createTenantLabel: SelectActiveTenantProps["createTenantLabel"] =
    undefined;
  export let currentTenantId: SelectActiveTenantProps["currentTenantId"] =
    undefined;
  export let onTenantChange: SelectActiveTenantProps["onTenantChange"] =
    undefined;
  export let formAction: SelectActiveTenantProps["formAction"] = undefined;
  export let className: SelectActiveTenantProps["className"] = undefined;
  export let placeholder: SelectActiveTenantProps["placeholder"] = undefined;

  async function handleChange(value: string) {
    if (value === CREATE_TENANT_VALUE) {
      onCreateTenant?.();
      return;
    }
    if (value === currentTenantId) return;
    isLoading = true;
    try {
      onTenantChange?.(value);
      if (formAction) {
        const formData = new FormData();
        formData.append("tenant_id", value);
        await formAction(formData);
      }
    } catch (error) {
      console.error("Failed to switch tenant:", error);
    } finally {
      isLoading = false;
    }
  }
  $: options = () => {
    const options = tenants.map((tenant) => ({
      value: tenant.id,
      label: tenant.name,
    }));
    if (onCreateTenant) {
      options.push({
        value: CREATE_TENANT_VALUE,
        label: createTenantLabel || "Create Tenant",
      });
    }
    return options;
  };

  let isLoading = false;
</script>

<Select
  className={`mx-4 max-w-64 ${className || ""}`}
  options={options()}
  value={currentTenantId}
  placeholder={currentTenantId ? undefined : placeholder || "Select tenant..."}
  disabled={isLoading}
  onChange={(value) => handleChange(value)}
/>