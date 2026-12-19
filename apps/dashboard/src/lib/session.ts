import { ResponseError, type SessionResponse } from "@omnibase/sdk";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { RETURN_TO_HEADER, safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";

export const SESSION_TOKEN_COOKIE = "omnibase_session_token";
export const OIDC_INIT_CODE_COOKIE = "omnibase_oidc_init_code";

export function sessionTokenCookieOptions(cookieDomain?: string) {
	return {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax" as const,
		path: "/",
		maxAge: 60 * 60 * 24 * 30,
		...(cookieDomain ? { domain: cookieDomain } : {}),
	};
}

export async function getSessionToken(): Promise<string | undefined> {
	const store = await cookies();
	return store.get(SESSION_TOKEN_COOKIE)?.value;
}

export async function setSessionToken(
	token: string,
	cookieDomain?: string,
): Promise<void> {
	const store = await cookies();
	store.set(
		SESSION_TOKEN_COOKIE,
		token,
		sessionTokenCookieOptions(cookieDomain),
	);
}

export function isUnauthorized(error: unknown): boolean {
	return error instanceof ResponseError && error.response.status === 401;
}

export function hasActiveTenant(session: SessionResponse): boolean {
	return Boolean(session.tenant);
}

type SessionResult = {
	session: SessionResponse | null;
	unauthorized: boolean;
};

async function loadSession(): Promise<SessionResult> {
	if (!(await getSessionToken())) {
		return { session: null, unauthorized: false };
	}

	const omnibase = await createClient();
	try {
		return { session: await omnibase.auth.getSession(), unauthorized: false };
	} catch (error) {
		if (!isUnauthorized(error)) throw error;
		return { session: null, unauthorized: true };
	}
}

export async function currentReturnTo(): Promise<string | undefined> {
	const store = await headers();
	return safeReturnTo(store.get(RETURN_TO_HEADER));
}

export async function protectedRoute(
	redirectTo = "/auth/login",
	returnTo?: string,
): Promise<SessionResponse> {
	const { session, unauthorized } = await loadSession();
	if (!session?.identity) {
		redirect(
			withReturnTo(
				unauthorized ? "/api/auth/logout" : redirectTo,
				returnTo ?? (await currentReturnTo()),
			),
		);
	}
	return session;
}
