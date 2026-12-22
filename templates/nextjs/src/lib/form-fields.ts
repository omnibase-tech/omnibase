import type { AuthFlow } from "@omnibase/sdk";

export function booleanFieldNames(flow?: Pick<AuthFlow, "ui">): Set<string> {
	const names = new Set<string>();
	for (const node of flow?.ui.nodes ?? []) {
		const { name, type, value } = node.attributes;
		if (name && (type === "checkbox" || typeof value === "boolean")) {
			names.add(name);
		}
	}
	return names;
}
