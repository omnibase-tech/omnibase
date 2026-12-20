/// <reference types="bun" />
import { expect, test } from "bun:test";
import { parseLinkedText, safeHref } from "./LinkedText";

test("splits text and markdown links", () => {
	expect(
		parseLinkedText(
			"I agree to the [Terms of Service](https://omnibase.tech/terms) and [Privacy Policy](/privacy)",
		),
	).toEqual([
		{ offset: 0, text: "I agree to the " },
		{
			offset: 15,
			text: "Terms of Service",
			href: "https://omnibase.tech/terms",
		},
		{ offset: 62, text: " and " },
		{ offset: 67, text: "Privacy Policy", href: "/privacy" },
	]);
});

test("plain text has no links", () => {
	expect(parseLinkedText("Email")).toEqual([{ offset: 0, text: "Email" }]);
});

test("unsafe links stay as plain text", () => {
	expect(parseLinkedText("[click](javascript:alert(1))")).toEqual([
		{ offset: 0, text: "[click](javascript:alert(1)" },
		{ offset: 27, text: ")" },
	]);
	expect(safeHref("//evil.example")).toBeUndefined();
	expect(safeHref("data:text/html,hi")).toBeUndefined();
});
