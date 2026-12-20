/// <reference types="bun" />
import { expect, test } from "bun:test";
import type { AuthFlow } from "@omnibase/sdk";
import { booleanFieldNames } from "./form-fields";

function flowWith(
	attributes: { name?: string; type?: string; value?: unknown }[],
): Pick<AuthFlow, "ui"> {
	return {
		ui: {
			nodes: attributes.map((a) => ({ attributes: a })),
		},
	} as unknown as Pick<AuthFlow, "ui">;
}

test("checkbox fields are boolean", () => {
	const names = booleanFieldNames(
		flowWith([
			{ name: "traits.email", type: "email", value: "a@example.com" },
			{ name: "traits.tos_2026_12_20", type: "checkbox" },
		]),
	);
	expect([...names]).toEqual(["traits.tos_2026_12_20"]);
});

test("hidden fields carrying a boolean value are boolean", () => {
	const names = booleanFieldNames(
		flowWith([
			{ name: "traits.tos_2026_12_20", type: "hidden", value: true },
			{ name: "traits.name.first", type: "hidden", value: "true" },
		]),
	);
	expect([...names]).toEqual(["traits.tos_2026_12_20"]);
});

test("no flow means no boolean fields", () => {
	expect(booleanFieldNames().size).toBe(0);
});
