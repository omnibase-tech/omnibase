import {
	Configuration,
	createClient as createOmnibaseClient,
} from "@omnibase/sdk";
import { PostgrestClient } from "@supabase/postgrest-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/omnibase";

const OMNIBASE_API_URL = process.env.OMNIBASE_API_URL?.replace(/\/+$/, "");
const MANAGED_HOSTING_API_URL = process.env.MANAGED_HOSTING_API_URL;
if (!MANAGED_HOSTING_API_URL) {
	throw new Error("MANAGED_HOSTING_API_URL must be set");
}

const OMNIBASE_POSTGREST_URL = `${OMNIBASE_API_URL}/api/v1/rest`;

export const createServerClient = async () => {
	const cookieStore = await cookies();
	const sessionToken = cookieStore.get("omnibase_session_token")?.value;
	const cookieHeader = cookieStore
		.getAll()
		.map((cookie) => `${cookie.name}=${cookie.value}`)
		.join("; ");

	return new PostgrestClient<Database>(OMNIBASE_POSTGREST_URL, {
		headers: sessionToken
			? { "X-Session-Token": sessionToken }
			: { Cookie: cookieHeader },
	});
};

export const createClient = async () => {
	return createOmnibaseClient(await getOmnibaseConfiguration());
};

const serviceKey = () => {
	const key = process.env.OMNIBASE_SERVICE_KEY;
	if (!key) {
		throw new Error("OMNIBASE_SERVICE_KEY must be set");
	}
	return key;
};

export const createServiceClient = (userId: string, tenantId?: string) =>
	createOmnibaseClient(
		new Configuration({
			basePath: OMNIBASE_API_URL,
			headers: {
				"X-Service-Key": serviceKey(),
				"X-User-Id": userId,
				...(tenantId ? { "X-Tenant-Id": tenantId } : {}),
			},
		}),
	);

export const createServiceDatabase = () =>
	new PostgrestClient(OMNIBASE_POSTGREST_URL, {
		headers: { "X-Service-Key": serviceKey() },
	});

export const createAppKeyClient = async () => {
	const appKey = serviceKey();
	const { identity, tenant } = await (await createClient()).auth.getSession();
	if (!identity || !tenant) {
		throw new Error("Sign in and choose a organization first");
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
};

export const getOmnibaseConfiguration = async () => {
	const cookieStore = await cookies();
	const sessionToken = cookieStore.get("omnibase_session_token")?.value;
	const cookieHeader = cookieStore
		.getAll()
		.map((cookie) => `${cookie.name}=${cookie.value}`)
		.join("; ");
	return new Configuration({
		basePath: OMNIBASE_API_URL,
		headers: sessionToken
			? { "X-Session-Token": sessionToken }
			: { Cookie: cookieHeader },
	});
};
