/// <reference types="bun" />

import { expect, test } from "bun:test";
import { returnToFromUrl, safeReturnTo, withReturnTo } from "./return-to";

test("safeReturnTo keeps a dashboard path with its query", () => {
	expect(safeReturnTo("/settings?create_key=true&permissions=all")).toBe(
		"/settings?create_key=true&permissions=all",
	);
});

test("safeReturnTo takes the first value of a repeated param", () => {
	expect(safeReturnTo(["/projects", "/settings"])).toBe("/projects");
});

test("safeReturnTo rejects other origins", () => {
	for (const value of [
		"https://evil.example/settings",
		"//evil.example/settings",
		"/\\evil.example/settings",
		"/\t/evil.example",
		"javascript:alert(1)",
		"settings",
	]) {
		expect(safeReturnTo(value)).toBeUndefined();
	}
});

test("safeReturnTo rejects auth, api and onboarding paths", () => {
	for (const value of [
		"/auth/login",
		"/api/auth/logout",
		"/onboarding",
		"/onboarding?return_to=/settings",
	]) {
		expect(safeReturnTo(value)).toBeUndefined();
	}
	expect(safeReturnTo("/authors")).toBe("/authors");
});

test("safeReturnTo drops the root path and the RSC marker", () => {
	expect(safeReturnTo("/")).toBeUndefined();
	expect(safeReturnTo("/settings?_rsc=abc&create_key=true")).toBe(
		"/settings?create_key=true",
	);
});

test("safeReturnTo ignores non-strings", () => {
	expect(safeReturnTo(undefined)).toBeUndefined();
	expect(safeReturnTo(null)).toBeUndefined();
});

test("withReturnTo appends an encoded return_to", () => {
	expect(
		withReturnTo("/auth/login", "/settings?create_key=true&permissions=all"),
	).toBe(
		"/auth/login?return_to=%2Fsettings%3Fcreate_key%3Dtrue%26permissions%3Dall",
	);
});

test("withReturnTo keeps existing query params", () => {
	expect(withReturnTo("/auth/verification?flow=abc", "/settings")).toBe(
		"/auth/verification?flow=abc&return_to=%2Fsettings",
	);
});

test("withReturnTo leaves the path alone without a return_to", () => {
	expect(withReturnTo("/onboarding", undefined)).toBe("/onboarding");
});

test("returnToFromUrl reads the return_to of a callback URL", () => {
	expect(
		returnToFromUrl(
			"https://dashboard.example/auth/callback?return_to=%2Fsettings",
		),
	).toBe("/settings");
});

test("returnToFromUrl ignores missing and unsafe values", () => {
	for (const value of [
		undefined,
		"",
		"https://dashboard.example/auth/callback",
		"https://dashboard.example/auth/callback?return_to=https%3A%2F%2Fevil.example",
	]) {
		expect(returnToFromUrl(value)).toBeUndefined();
	}
});
