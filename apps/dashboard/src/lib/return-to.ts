export const RETURN_TO_PARAM = "return_to";
export const RETURN_TO_HEADER = "x-omnibase-return-to";

const BASE = "http://dashboard.invalid";
const EXCLUDED_PREFIXES = ["/auth", "/api", "/onboarding"];

export function safeReturnTo(value: unknown): string | undefined {
	const raw = Array.isArray(value) ? value[0] : value;
	if (typeof raw !== "string" || !raw.startsWith("/")) return undefined;

	let url: URL;
	try {
		url = new URL(raw, BASE);
	} catch {
		return undefined;
	}
	if (url.origin !== BASE) return undefined;
	if (
		EXCLUDED_PREFIXES.some(
			(prefix) =>
				url.pathname === prefix || url.pathname.startsWith(`${prefix}/`),
		)
	)
		return undefined;

	url.searchParams.delete("_rsc");
	const path = `${url.pathname}${url.search}`;
	return path === "/" ? undefined : path;
}

export function withReturnTo(path: string, returnTo?: string): string {
	if (!returnTo) return path;
	const url = new URL(path, BASE);
	url.searchParams.set(RETURN_TO_PARAM, returnTo);
	return `${url.pathname}${url.search}`;
}

export function returnToFromUrl(value?: string): string | undefined {
	if (!value) return undefined;
	try {
		return safeReturnTo(new URL(value, BASE).searchParams.get(RETURN_TO_PARAM));
	} catch {
		return undefined;
	}
}
