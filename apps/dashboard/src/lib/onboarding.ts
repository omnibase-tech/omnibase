import { withReturnTo } from "@/lib/return-to";

export const ONBOARDING_ERRORS = {
	create_free:
		"You can't create another organization while you're in one on the Free plan.",
	join_free:
		"That organization is on the Free plan, and you can only be in one of those.",
	invite_invalid:
		"This invite isn't valid anymore. Ask for a new one to be sent.",
	invite_email:
		"This invite was sent to a different email address. Sign in with that one to join.",
	failed: "Something went wrong. Try again in a minute.",
} as const;

export type OnboardingError = keyof typeof ONBOARDING_ERRORS;

export function onboardingErrorMessage(value: unknown): string | undefined {
	return typeof value === "string" && Object.hasOwn(ONBOARDING_ERRORS, value)
		? ONBOARDING_ERRORS[value as OnboardingError]
		: undefined;
}

export function onboardingPath({
	error,
	token,
	returnTo,
}: {
	error?: OnboardingError;
	token?: string;
	returnTo?: string;
} = {}): string {
	const query = new URLSearchParams({ new: "1" });
	if (error) query.set("error", error);
	if (token) query.set("token", token);
	return withReturnTo(`/onboarding?${query}`, returnTo);
}

export function inviteError(status: number | undefined): OnboardingError {
	if (status === 400) return "invite_invalid";
	if (status === 403) return "invite_email";
	return "failed";
}
