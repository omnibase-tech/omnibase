/// <reference types="bun" />

import { expect, test } from "bun:test";
import type { NamespaceDefinitionResponse } from "@omnibase/sdk";
import { permissionsFromKeys, splitPermissions } from "./key-permissions";

const definitions = [
	{
		namespace: "Tenant",
		relations: ["can_view_projects", "can_delete_projects"],
		relationsMetadata: null,
	},
] as unknown as NamespaceDefinitionResponse[];

test("a key's permissions survive an edit that changes nothing", () => {
	const permissions = [
		{ namespace: "Tenant", relation: "can_view_projects" },
		{ namespace: "Tenant", relation: "can_do_something_old" },
		{ namespace: "Project", relation: "can_view_logs", object: "p1" },
	];
	const { selected, kept } = splitPermissions(permissions, definitions);
	expect(selected).toEqual(["tenant#can_view_projects"]);
	expect([...permissionsFromKeys(selected, definitions), ...kept]).toEqual(
		permissions,
	);
});

test("permissionsFromKeys restores namespace casing and keeps objects", () => {
	expect(
		permissionsFromKeys(
			["tenant#can_delete_projects", "project:p1#can_view_logs", "broken"],
			[...definitions, { namespace: "Project" } as NamespaceDefinitionResponse],
		),
	).toEqual([
		{ namespace: "Tenant", relation: "can_delete_projects" },
		{ namespace: "Project", relation: "can_view_logs", object: "p1" },
	]);
});
