import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { RETURN_TO_PARAM, safeReturnTo, withReturnTo } from "@/lib/return-to";
import { createClient } from "@/lib/server";
import { OIDC_INIT_CODE_COOKIE, SESSION_TOKEN_COOKIE } from "@/lib/session";

async function logout(req: Request): Promise<Response> {
	const store = await cookies();
	const cookieHeader = store
		.getAll()
		.map((cookie) => `${cookie.name}=${cookie.value}`)
		.join("; ");

	if (cookieHeader) {
		try {
			const omnibase = await createClient();
			await omnibase.auth.logout({ cookie: cookieHeader });
		} catch (error) {
			console.error("Logout request failed:", error);
		}
	}

	const returnTo = safeReturnTo(
		new URL(req.url).searchParams.get(RETURN_TO_PARAM),
	);
	const res = NextResponse.redirect(
		new URL(withReturnTo("/auth/login", returnTo), req.url),
	);
	res.cookies.delete(SESSION_TOKEN_COOKIE);
	res.cookies.delete(OIDC_INIT_CODE_COOKIE);
	return res;
}

export async function GET(req: Request) {
	return logout(req);
}

export async function POST(req: Request) {
	return logout(req);
}
