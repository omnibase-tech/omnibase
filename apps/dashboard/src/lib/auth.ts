import { OIDC_INIT_CODE_COOKIE, setSessionToken } from "@omnibase/nextjs/auth";
import type {
	AuthFlowContinue,
	AuthFlowResult,
	SubmitAuthFlowRequest,
} from "@omnibase/sdk";
import _ from "lodash";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export type AuthFlowType =
	| "login"
	| "registration"
	| "recovery"
	| "verification"
	| "settings";

const FIELD_ALIASES: Record<string, string> = {
	init_code: "initCode",
	lookup_secret: "lookupSecret",
	totp_code: "totpCode",
};

export async function formDataToSubmitBody(
	formData: FormData,
	initCode?: string,
): Promise<SubmitAuthFlowRequest> {
	const body = {} as SubmitAuthFlowRequest;

	for (const [key, value] of formData.entries()) {
		if (key === "csrf_token" || typeof value !== "string") continue;
		_.set(body, FIELD_ALIASES[key] ?? key, value);
	}

	if (!body.method && body.provider) {
		body.method = "oidc";
	}

	if (initCode) {
		body.initCode = initCode;
		await setOidcInitCodeCookie(initCode);
	}

	return body;
}

export async function handleAuthFlowResult(
	type: AuthFlowType,
	result: AuthFlowResult,
	successPath = "/",
): Promise<never> {
	const continues = result._continue ?? [];
	const nextTarget = continueTarget(continues);
	const flowPath = `/auth/${type}`;

	switch (result.state) {
		case "session":
			if (result.sessionToken) {
				await setSessionToken(
					result.sessionToken,
					process.env.OMNIBASE_COOKIE_DOMAIN,
				);
			}
			return redirect(nextTarget ?? successPath);
		case "redirect":
			if (result.redirectTo) redirect(result.redirectTo);
			return redirect(flowPath);
		case "continue": {
			const session = continues.find((item) => item.sessionToken);
			if (session?.sessionToken) {
				await setSessionToken(
					session.sessionToken,
					process.env.OMNIBASE_COOKIE_DOMAIN,
				);
			}
			if (nextTarget) redirect(nextTarget);
			if (session?.sessionToken) redirect(successPath);
			return redirect(flowPath);
		}
		case "flow":
			if (result.flow?.id) redirect(`${flowPath}?flow=${result.flow.id}`);
			return redirect(flowPath);
		default:
			return redirect(flowPath);
	}
}

function continueTarget(continues: AuthFlowContinue[]): string | undefined {
	const verification = continues.find(
		(item) => item.action === "show_verification_ui" && item.flowId,
	);
	if (verification?.flowId) {
		return `/auth/verification?flow=${verification.flowId}`;
	}

	const settings = continues.find(
		(item) => item.action === "show_settings_ui" && item.flowId,
	);
	if (settings?.flowId) {
		return `/auth/settings?flow=${settings.flowId}`;
	}

	const recovery = continues.find(
		(item) => item.action === "show_recovery_ui" && item.flowId,
	);
	if (recovery?.flowId) {
		return `/auth/recovery?flow=${recovery.flowId}`;
	}

	const browserRedirect = continues.find((item) => item.redirectTo);
	return browserRedirect?.redirectTo;
}

async function setOidcInitCodeCookie(initCode: string): Promise<void> {
	const store = await cookies();
	store.set(OIDC_INIT_CODE_COOKIE, initCode, {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		path: "/",
		maxAge: 600,
	});
}

async function appOrigin(): Promise<string> {
	const h = await headers();
	const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
	const proto =
		h.get("x-forwarded-proto") ??
		(process.env.NODE_ENV === "production" ? "https" : "http");
	return `${proto}://${host}`;
}

export async function redirectSameOrigin(href: string): Promise<never> {
	const origin = await appOrigin();

	let url: URL;
	try {
		url = new URL(href, origin);
	} catch {
		redirect("/");
	}

	if (url.origin !== origin) redirect("/");
	redirect(`${url.pathname}${url.search}${url.hash}`);
}
