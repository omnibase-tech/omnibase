import type { NamespaceDefinitionResponse } from "@omnibase/sdk";

export function allTenantPermissionKeys(
	definitions: NamespaceDefinitionResponse[],
): string[] {
	return definitions
		.filter((d) => d.namespace.toLowerCase() === "tenant")
		.flatMap((d) => {
			const relations =
				d.relationsMetadata && d.relationsMetadata.length > 0
					? d.relationsMetadata.map((rm) => rm.name)
					: (d.relations ?? []).filter(
							(rel) => rel.startsWith("can_") || rel.startsWith("is_"),
						);
			return relations.map((rel) => `${d.namespace.toLowerCase()}#${rel}`);
		});
}
