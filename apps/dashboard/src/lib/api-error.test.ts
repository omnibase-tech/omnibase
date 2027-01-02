import { expect, test } from "bun:test";
import { ResponseError } from "@omnibase/sdk";
import { apiErrorMessage } from "./api-error";

const failure = (body: string) =>
	new ResponseError(new Response(body, { status: 409 }));

test("shows the API's own message", async () => {
	expect(
		await apiErrorMessage(
			failure('{"detail":"A sender with this name already exists"}'),
			"Try again",
		),
	).toBe("A sender with this name already exists");
});

test("falls back when there is no readable message", async () => {
	expect(await apiErrorMessage(failure("<html>"), "Try again")).toBe(
		"Try again",
	);
	expect(await apiErrorMessage(failure("{}"), "Try again")).toBe("Try again");
	expect(await apiErrorMessage(new Error("secret"), "Try again")).toBe(
		"Try again",
	);
});
