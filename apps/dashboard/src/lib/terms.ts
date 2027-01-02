export const TERMS_TRAIT = "tos_2026_12_20";

export function hasAcceptedTerms(traits: unknown): boolean {
	return (
		typeof traits === "object" &&
		traits !== null &&
		(traits as Record<string, unknown>)[TERMS_TRAIT] === true
	);
}
