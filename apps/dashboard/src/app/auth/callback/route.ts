import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/server";
import {
	OIDC_INIT_CODE_COOKIE,
	SESSION_TOKEN_COOKIE,
	sessionTokenCookieOptions,
} from "@/lib/session";

export async function GET(req: Request) {
	const url = new URL(req.url);
	const returnToCode = url.searchParams.get("code");
	const store = await cookies();
	const initCode = store.get(OIDC_INIT_CODE_COOKIE)?.value;

	const fail = (reason: string): Response => {
		const res = NextResponse.redirect(
			new URL(`/auth/login?auth_error=${reason}`, url),
		);
		res.cookies.delete(OIDC_INIT_CODE_COOKIE);
		return res;
	};

	if (!returnToCode) return fail("missing_return_to_code");
	if (!initCode) return fail("missing_init_code");

	let sessionToken: string | undefined;
	try {
		const omnibase = await createClient();
		const response = await omnibase.auth.exchangeSessionToken({
			initCode,
			returnToCode,
		});
		sessionToken = response.sessionToken;
	} catch {
		return fail("exchange_failed");
	}

	if (!sessionToken) return fail("exchange_failed");

	const res = NextResponse.redirect(new URL("/onboarding", url));
	res.cookies.set(
		SESSION_TOKEN_COOKIE,
		sessionToken,
		sessionTokenCookieOptions(process.env.OMNIBASE_COOKIE_DOMAIN),
	);
	res.cookies.delete(OIDC_INIT_CODE_COOKIE);
	return res;
}
