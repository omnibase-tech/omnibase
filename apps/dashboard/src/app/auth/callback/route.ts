import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { RETURN_TO_PARAM, safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";
import {
	OIDC_INIT_CODE_COOKIE,
	SESSION_TOKEN_COOKIE,
	sessionTokenCookieOptions,
} from "@/lib/session";

export async function GET(req: Request) {
	const url = new URL(req.url);
	const returnToCode = url.searchParams.get("code");
	const returnTo = safeReturnTo(url.searchParams.get(RETURN_TO_PARAM));
	const store = await cookies();
	const initCode = store.get(OIDC_INIT_CODE_COOKIE)?.value;

	const fail = (reason: string): Response => {
		const res = NextResponse.redirect(
			new URL(withReturnTo(`/auth/login?auth_error=${reason}`, returnTo), url),
		);
		res.cookies.delete(OIDC_INIT_CODE_COOKIE);
		return res;
	};

	if (!returnToCode) {
		const loginFlow = url.searchParams.get("flow");
		if (loginFlow) {
			const res = NextResponse.redirect(
				new URL(
					withReturnTo(
						`/auth/login?flow=${encodeURIComponent(loginFlow)}`,
						returnTo,
					),
					url,
				),
			);
			res.cookies.delete(OIDC_INIT_CODE_COOKIE);
			return res;
		}
		if (store.get(SESSION_TOKEN_COOKIE)) {
			return NextResponse.redirect(
				new URL(withReturnTo("/onboarding", returnTo), url),
			);
		}
		return fail("missing_return_to_code");
	}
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

	const res = NextResponse.redirect(
		new URL(withReturnTo("/onboarding", returnTo), url),
	);
	res.cookies.set(
		SESSION_TOKEN_COOKIE,
		sessionToken,
		sessionTokenCookieOptions(process.env.OMNIBASE_COOKIE_DOMAIN),
	);
	res.cookies.delete(OIDC_INIT_CODE_COOKIE);
	return res;
}
