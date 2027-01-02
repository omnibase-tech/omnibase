import {
	Configuration,
	createClient as createOmnibaseClient,
} from "@omnibase/sdk";
import { PostgrestClient } from "@supabase/postgrest-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

const OMNIBASE_API_URL = (
	process.env.OMNIBASE_API_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

const OMNIBASE_POSTGREST_URL = `${OMNIBASE_API_URL}/api/v1/rest`;

async function cookieHeader(): Promise<string> {
	const store = await cookies();
	return store
		.getAll()
		.map((cookie) => `${cookie.name}=${cookie.value}`)
		.join("; ");
}

export async function getOmnibaseConfiguration() {
	const store = await cookies();
	const sessionToken = store.get("omnibase_session_token")?.value;
	const header = await cookieHeader();
	return new Configuration({
		basePath: OMNIBASE_API_URL,
		headers: sessionToken
			? { "X-Session-Token": sessionToken }
			: { Cookie: header },
	});
}

export async function createClient() {
	return createOmnibaseClient(await getOmnibaseConfiguration());
}

function serviceKey(): string {
	const key = process.env.OMNIBASE_SERVICE_KEY;
	if (!key) {
		throw new Error("OMNIBASE_SERVICE_KEY must be set");
	}
	return key;
}

export function createServiceClient(userId: string) {
	return createOmnibaseClient(
		new Configuration({
			basePath: OMNIBASE_API_URL,
			headers: { "X-Service-Key": serviceKey(), "X-User-Id": userId },
		}),
	);
}

export async function createAppKeyClient() {
	const appKey = serviceKey();
	const { identity, tenant } = await (await createClient()).auth.getSession();
	if (!identity || !tenant) {
		throw new Error("Sign in and choose a workspace first");
	}
	return createOmnibaseClient(
		new Configuration({
			basePath: OMNIBASE_API_URL,
			headers: {
				"X-App-Key": appKey,
				"X-User-Id": identity.id,
				"X-Tenant-Id": tenant.id,
			},
		}),
	);
}

export async function createServerClient() {
	const store = await cookies();
	const sessionToken = store.get("omnibase_session_token")?.value;
	const header = await cookieHeader();
	return new PostgrestClient<Database>(OMNIBASE_POSTGREST_URL, {
		headers: sessionToken
			? { "X-Session-Token": sessionToken }
			: { Cookie: header },
	});
}

export function apiBaseUrl(): string {
	return OMNIBASE_API_URL;
}
