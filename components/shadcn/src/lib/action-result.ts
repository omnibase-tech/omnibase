export type ActionResult = { error?: string } | undefined;
export type ActionResponse = Promise<void> | Promise<ActionResult>;

export async function runAction(
	action: () => ActionResponse | undefined,
	fallback: string,
): Promise<string | null> {
	try {
		const result = await action();
		return result?.error ?? null;
	} catch (error) {
		return error instanceof Error && error.message ? error.message : fallback;
	}
}
