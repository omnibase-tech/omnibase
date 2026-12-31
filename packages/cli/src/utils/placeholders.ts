const PLACEHOLDER = /\{([A-Z][A-Z0-9_]*)\}/g;

export interface UnfilledPlaceholder {
	name: string;
	location: string;
}

export function findUnfilledPlaceholders(
	value: unknown,
	location: string,
): UnfilledPlaceholder[] {
	if (typeof value === "string") {
		return [...value.matchAll(PLACEHOLDER)].map((match) => ({
			name: match[1],
			location,
		}));
	}
	if (Array.isArray(value)) {
		return value.flatMap((item) => findUnfilledPlaceholders(item, location));
	}
	if (value !== null && typeof value === "object") {
		return Object.entries(value).flatMap(([key, item]) =>
			findUnfilledPlaceholders(item, `${location} ${key}`.trim()),
		);
	}
	return [];
}

export function assertPlaceholdersFilled(
	unfilled: UnfilledPlaceholder[],
	envName: string,
): void {
	if (unfilled.length === 0) return;

	const locations = new Map<string, Set<string>>();
	for (const { name, location } of unfilled) {
		locations.set(name, (locations.get(name) ?? new Set()).add(location));
	}
	const lines = [...locations].map(
		([name, places]) => `  ${name} (used in ${[...places][0]})`,
	);
	const hint = locations.has("STRIPE_WEBHOOK_SECRET")
		? "\n'omnibase sync' saves STRIPE_WEBHOOK_SECRET for you."
		: "";
	throw new Error(
		`These settings have no value for '${envName}':\n${lines.join("\n")}\n` +
			`Set them in omnibase/.env.${envName}, or remove them from your config.${hint}`,
	);
}

export function dropDisabledOidcProviders(
	payload: Record<string, unknown>,
): void {
	const auth = payload.auth as Record<string, unknown> | undefined;
	const selfservice = auth?.selfservice as Record<string, unknown> | undefined;
	const methods = selfservice?.methods as Record<string, unknown> | undefined;
	const oidc = methods?.oidc as Record<string, unknown> | undefined;
	if (oidc && oidc.enabled !== true) delete oidc.config;
}
