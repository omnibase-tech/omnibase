/// <reference types="bun" />
import { expect, test } from "bun:test";
import { parseLinkedText } from "./LinkedText";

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

test("any link target is kept", () => {
	expect(parseLinkedText("[Mail us](mailto:legal@example.com)")).toEqual([
		{ offset: 0, text: "Mail us", href: "mailto:legal@example.com" },
	]);
});
