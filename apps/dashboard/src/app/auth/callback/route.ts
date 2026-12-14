import { createSessionTokenExchangeHandler } from "@omnibase/nextjs/auth";

export const GET = createSessionTokenExchangeHandler({
	success_path: "/",
	cookie_domain: process.env.OMNIBASE_COOKIE_DOMAIN,
});
