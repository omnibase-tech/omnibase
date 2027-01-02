import "server-only";

import { cookies } from "next/headers";

export class ManagedHostingError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

export async function managedHosting<T>(
	path: string,
	init: { method?: string; body?: unknown } = {},
): Promise<T> {
	const cookieStore = await cookies();
	const response = await fetch(
		`${process.env.MANAGED_HOSTING_API_URL}/api/v1${path}`,
		{
			method: init.method ?? "GET",
			headers: {
				"Content-Type": "application/json",
				Cookie: cookieStore
					.getAll()
					.map((cookie) => `${cookie.name}=${cookie.value}`)
					.join("; "),
			},
			body: init.body === undefined ? undefined : JSON.stringify(init.body),
			cache: "no-store",
		},
	);
	const result = await response.json().catch(() => null);
	if (!response.ok) {
		throw new ManagedHostingError(
			typeof result?.error === "string" && response.status < 500
				? result.error
				: "Something went wrong. Try again in a minute.",
			response.status,
		);
	}
	return (Array.isArray(result) ? result : result?.data) as T;
}
