/// <reference types="bun" />

import { expect, test } from "bun:test";
import { cloudBranches, projectHref } from "./project-branches";

const branch = (name: string, type = "deployed", status = "active") => ({
	name,
	type,
	status,
});

test("a project with only local or deleted branches is local", () => {
	const branches = [
		branch("local-1", "local"),
		branch("main", "deployed", "deleted"),
	];
	expect(cloudBranches(branches)).toEqual([]);
	expect(projectHref("p1", branches)).toBe("/projects/p1");
	expect(projectHref("p1", [])).toBe("/projects/p1");
});

test("a cloud project opens main when it has one", () => {
	expect(projectHref("p1", [branch("dev"), branch("main")])).toBe(
		"/projects/p1/main/dashboard",
	);
});

test("a cloud project without main opens a running branch", () => {
	expect(
		projectHref("p1", [branch("old", "deployed", "failed"), branch("dev")]),
	).toBe("/projects/p1/dev/dashboard");
});
