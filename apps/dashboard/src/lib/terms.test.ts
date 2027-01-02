/// <reference types="bun" />

import { expect, test } from "bun:test";
import { hasAcceptedTerms, TERMS_TRAIT } from "./terms";

test("hasAcceptedTerms is true only for an accepted trait", () => {
	expect(hasAcceptedTerms({ [TERMS_TRAIT]: true })).toBe(true);
});

test("hasAcceptedTerms is false for missing or other values", () => {
	for (const traits of [
		undefined,
		null,
		"true",
		{},
		{ email: "user@example.com" },
		{ [TERMS_TRAIT]: false },
		{ [TERMS_TRAIT]: "true" },
	]) {
		expect(hasAcceptedTerms(traits)).toBe(false);
	}
});
