import type {
	AuthFlow,
	AuthFlowContinue,
	AuthFlowResult,
	SubmitAuthFlowRequest,
} from "@omnibase/sdk";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { booleanFieldNames } from "@/lib/form-fields";
import { withReturnTo } from "@/lib/return-to";
import { OIDC_INIT_CODE_COOKIE, setSessionToken } from "@/lib/session";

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
	flow: Pick<AuthFlow, "ui" | "sessionTokenExchangeCode">,
): Promise<SubmitAuthFlowRequest> {
	const body = {} as SubmitAuthFlowRequest;
	const booleanFields = booleanFieldNames(flow);
	const initCode = flow.sessionTokenExchangeCode;

	for (const [key, value] of formData.entries()) {
		if (key === "csrf_token" || typeof value !== "string") continue;
		setNested(
			body as unknown as Record<string, unknown>,
			FIELD_ALIASES[key] ?? key,
			booleanFields.has(key) ? value === "true" : value,
		);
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

function setNested(
	target: Record<string, unknown>,
	key: string,
	value: unknown,
): void {
	const parts = key.split(".");
	let current = target;
	for (const part of parts.slice(0, -1)) {
		const next = current[part];
		if (!next || typeof next !== "object") current[part] = {};
		current = current[part] as Record<string, unknown>;
	}
	current[parts[parts.length - 1]] = value;
}

export async function handleAuthFlowResult(
	type: AuthFlowType,
	result: AuthFlowResult,
	successPath = "/projects",
	returnTo?: string,
): Promise<never> {
	const continues = result._continue ?? [];
	const nextTarget = continueTarget(continues, returnTo);
	const flowPath = withReturnTo(`/auth/${type}`, returnTo);
	const successRedirect = withReturnTo(successPath, returnTo);

	switch (result.state) {
		case "session":
			if (result.sessionToken) {
				await setSessionToken(
					result.sessionToken,
					process.env.OMNIBASE_COOKIE_DOMAIN,
				);
			}
			return redirect(nextTarget ?? successRedirect);
		case "redirect":
			if (result.redirectTo) redirect(result.redirectTo);
			return redirect(flowPath);
		case "continue": {
			const session =
				result.sessionToken ?? continues.find((item) => item.sessionToken)?.sessionToken;
			if (session) {
				await setSessionToken(
					session,
					process.env.OMNIBASE_COOKIE_DOMAIN,
				);
			}
			if (nextTarget) redirect(nextTarget);
			if (session) redirect(successRedirect);
			return redirect(flowPath);
		}
		case "flow":
			if (result.flow?.id)
				redirect(
					withReturnTo(`/auth/${type}?flow=${result.flow.id}`, returnTo),
				);
			return redirect(flowPath);
		default:
			return redirect(flowPath);
	}
}

function continueTarget(
	continues: AuthFlowContinue[],
	returnTo?: string,
): string | undefined {
	const verification = continues.find(
		(item) => item.action === "show_verification_ui" && item.flowId,
	);
	if (verification?.flowId) {
		return withReturnTo(
			`/auth/verification?flow=${verification.flowId}`,
			returnTo,
		);
	}

	const settings = continues.find(
		(item) => item.action === "show_settings_ui" && item.flowId,
	);
	if (settings?.flowId) {
		return withReturnTo(`/auth/settings?flow=${settings.flowId}`, returnTo);
	}

	const recovery = continues.find(
		(item) => item.action === "show_recovery_ui" && item.flowId,
	);
	if (recovery?.flowId) {
		return withReturnTo(`/auth/recovery?flow=${recovery.flowId}`, returnTo);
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
