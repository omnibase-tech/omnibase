"use client";
import * as React from "react";
import { useState } from "react";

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

import Select from "../base/select";
const CREATE_TENANT_VALUE = "__create_tenant__";

function SelectActiveTenant(props: SelectActiveTenantProps) {
  const [isLoading, setIsLoading] = useState(() => false);

  function options() {
    const options = props.tenants.map((tenant) => ({
      value: tenant.id,
      label: tenant.name,
    }));
    if (props.onCreateTenant) {
      options.push({
        value: CREATE_TENANT_VALUE,
        label: props.createTenantLabel || "Create Tenant",
      });
    }
    return options;
  }

  async function handleChange(value: string) {
    if (value === CREATE_TENANT_VALUE) {
      props.onCreateTenant?.();
      return;
    }
    if (value === props.currentTenantId) return;
    setIsLoading(true);
    try {
      props.onTenantChange?.(value);
      if (props.formAction) {
        const formData = new FormData();
        formData.append("tenant_id", value);
        await props.formAction(formData);
      }
    } catch (error) {
      console.error("Failed to switch tenant:", error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Select
      className={`mx-4 max-w-64 ${props.className || ""}`}
      options={options()}
      value={props.currentTenantId}
      placeholder={
        props.currentTenantId
          ? undefined
          : props.placeholder || "Select tenant..."
      }
      disabled={isLoading}
      onChange={(value) => handleChange(value)}
    />
  );
}

export default SelectActiveTenant;
