export type OwnItems = Record<string, string[]>;

export function keepOwnItems(
	permissions: string[],
	items: OwnItems,
): string[] {
	return permissions.filter((permission) => {
		const target = permission.split("#")[0] ?? "";
		const colon = target.indexOf(":");
		if (colon === -1) return true;
		const ids = new Map(Object.entries(items)).get(
			target.slice(0, colon).toLowerCase(),
		);
		return ids?.includes(target.slice(colon + 1)) ?? false;
	});
}
