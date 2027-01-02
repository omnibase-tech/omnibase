/// <reference types="bun" />

import { expect, test } from "bun:test";
import { deleteOrganization } from "./delete-organization";

function steps(calls: string[], failures: Record<string, Error> = {}) {
	const step = async (name: string) => {
		calls.push(name);
		if (failures[name]) throw failures[name];
	};
	return {
		canDelete: async () => true,
		listActiveKeys: async () => [{ id: "k" }],
		revokeKey: (id: string) => step(`key ${id}`),
		listProjects: async () => [{ id: "a" }, { id: "b" }],
		deleteProject: (id: string) => step(`project ${id}`),
		deleteTenant: () => step("tenant"),
	};
}

test("revokes keys, then deletes projects, then the organization", async () => {
	const calls: string[] = [];
	expect(await deleteOrganization(steps(calls))).toBeNull();
	expect(calls).toEqual(["key k", "project a", "project b", "tenant"]);
});

test("deletes nothing without permission", async () => {
	const calls: string[] = [];
	const error = await deleteOrganization({
		...steps(calls),
		canDelete: async () => false,
	});
	expect(error).toContain("permission");
	expect(calls).toEqual([]);
});

test("keeps the organization when a project can't be deleted", async () => {
	const calls: string[] = [];
	const failure = new Error("Something went wrong");
	await expect(
		deleteOrganization(steps(calls, { "project b": failure })),
	).rejects.toBe(failure);
	expect(calls).toEqual(["key k", "project a", "project b"]);
});

test("deletes nothing when a key can't be revoked", async () => {
	const calls: string[] = [];
	const failure = new Error("Something went wrong");
	await expect(
		deleteOrganization(steps(calls, { "key k": failure })),
	).rejects.toBe(failure);
	expect(calls).toEqual(["key k"]);
});
