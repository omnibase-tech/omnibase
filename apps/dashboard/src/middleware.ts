import { type NextRequest, NextResponse } from "next/server";
import { RETURN_TO_HEADER, safeReturnTo } from "@/lib/return-to";

export function middleware(request: NextRequest) {
	const headers = new Headers(request.headers);
	headers.delete(RETURN_TO_HEADER);

	const returnTo = safeReturnTo(
		`${request.nextUrl.pathname}${request.nextUrl.search}`,
	);
	if (returnTo) headers.set(RETURN_TO_HEADER, returnTo);

	return NextResponse.next({ request: { headers } });
}

export const config = {
	matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
