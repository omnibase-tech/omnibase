import type { NamespaceDefinitionResponse } from "@omnibase/sdk";
import type { Permission } from "./actions";
import { allTenantPermissionKeys } from "./all-permissions";

function parseKey(key: string): Permission | null {
	const [target, relation] = key.split("#");
	if (!target || !relation) return null;
	const colon = target.indexOf(":");
	if (colon === -1) return { namespace: target, relation };
	return {
		namespace: target.slice(0, colon),
		relation,
		object: target.slice(colon + 1),
	};
}

export function permissionsFromKeys(
	keys: string[],
	definitions: NamespaceDefinitionResponse[],
): Permission[] {
	const originalNamespace = new Map(
		definitions.map((d) => [d.namespace.toLowerCase(), d.namespace]),
	);
	return keys.flatMap((key) => {
		const parsed = parseKey(key);
		if (!parsed) return [];
		const namespace =
			originalNamespace.get(parsed.namespace) ?? parsed.namespace;
		const permission: Permission = { namespace, relation: parsed.relation };
		if (namespace.toLowerCase() !== "tenant" && parsed.object) {
			permission.object = parsed.object;
		}
		return [permission];
	});
}

export function splitPermissions(
	permissions: Permission[],
	definitions: NamespaceDefinitionResponse[],
): { selected: string[]; kept: Permission[] } {
	const editable = new Set(allTenantPermissionKeys(definitions));
	const selected: string[] = [];
	const kept: Permission[] = [];
	for (const permission of permissions) {
		const key = `${permission.namespace.toLowerCase()}#${permission.relation}`;
		if (!permission.object && editable.has(key)) selected.push(key);
		else kept.push(permission);
	}
	return { selected, kept };
}
