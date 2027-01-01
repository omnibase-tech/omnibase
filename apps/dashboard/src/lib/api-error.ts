import { ResponseError } from "@omnibase/sdk";

export async function apiErrorMessage(
	error: unknown,
	fallback: string,
): Promise<string> {
	if (!(error instanceof ResponseError)) return fallback;
	try {
		const body = await error.response.json();
		return typeof body?.detail === "string" ? body.detail : fallback;
	} catch {
		return fallback;
	}
}
