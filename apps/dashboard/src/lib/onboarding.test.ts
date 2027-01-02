import { expect, test } from "bun:test";
import {
	inviteError,
	onboardingErrorMessage,
	onboardingPath,
} from "./onboarding";

test("the page opens for someone who already has an organization", () => {
	expect(onboardingPath()).toBe("/onboarding?new=1");
});

test("a failed join keeps the invite and where to go next", () => {
	const url = new URL(
		onboardingPath({ error: "join_free", token: "t&1", returnTo: "/billing" }),
		"https://dashboard.test",
	);
	expect(Object.fromEntries(url.searchParams)).toEqual({
		new: "1",
		error: "join_free",
		token: "t&1",
		return_to: "/billing",
	});
});

test("only known errors are shown", () => {
	expect(onboardingErrorMessage("join_free")).toContain("Free plan");
	expect(onboardingErrorMessage("toString")).toBeUndefined();
	expect(onboardingErrorMessage(undefined)).toBeUndefined();
});

test("invite problems are told apart", () => {
	expect(inviteError(400)).toBe("invite_invalid");
	expect(inviteError(403)).toBe("invite_email");
	expect(inviteError(500)).toBe("failed");
	expect(inviteError(undefined)).toBe("failed");
});
