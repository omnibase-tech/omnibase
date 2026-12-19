/// <reference types="bun" />

import { expect, test } from "bun:test";
import type { NamespaceDefinitionResponse } from "@omnibase/sdk";
import { allTenantPermissionKeys } from "./all-permissions";

function definition(
	overrides: Partial<NamespaceDefinitionResponse>,
): NamespaceDefinitionResponse {
	return {
		namespace: "Tenant",
		relations: null,
		relationsMetadata: null,
		...overrides,
	} as NamespaceDefinitionResponse;
}

test("allTenantPermissionKeys uses relation metadata when present", () => {
	const keys = allTenantPermissionKeys([
		definition({
			relations: ["members", "can_ignored"],
			relationsMetadata: [
				{ name: "can_view_billing" },
				{ name: "can_manage_keys" },
			] as NamespaceDefinitionResponse["relationsMetadata"],
		}),
	]);

	expect(keys).toEqual(["tenant#can_view_billing", "tenant#can_manage_keys"]);
});

test("allTenantPermissionKeys falls back to can_ and is_ relations", () => {
	const keys = allTenantPermissionKeys([
		definition({ relations: ["members", "can_invite", "is_owner"] }),
	]);

	expect(keys).toEqual(["tenant#can_invite", "tenant#is_owner"]);
});

test("allTenantPermissionKeys skips namespaces that need an object", () => {
	const keys = allTenantPermissionKeys([
		definition({ namespace: "Project", relations: ["can_deploy"] }),
	]);

	expect(keys).toEqual([]);
});
