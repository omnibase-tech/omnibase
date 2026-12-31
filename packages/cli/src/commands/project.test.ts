import { describe, expect, test } from "bun:test";
import { pickProject, projectLocation } from "./project";

const projects = [
	{ id: "1", name: "shop", slug: "red-fox", has_cloud_branch: true },
	{ id: "2", name: "shop", slug: "blue-owl", has_cloud_branch: false },
	{ id: "3", name: "blog", slug: "green-elk" },
];

describe("pickProject", () => {
	test("finds a project by id, slug, or name", () => {
		expect(pickProject(projects, "2").slug).toBe("blue-owl");
		expect(pickProject(projects, "red-fox").id).toBe("1");
		expect(pickProject(projects, "blog").id).toBe("3");
	});

	test("refuses to guess between projects with the same name", () => {
		expect(() => pickProject(projects, "shop")).toThrow("red-fox, blue-owl");
	});

	test("fails when nothing matches", () => {
		expect(() => pickProject(projects, "nope")).toThrow("not found");
	});
});

test("projects show whether they are in the cloud", () => {
	expect(projects.map(projectLocation)).toEqual(["cloud", "local only", ""]);
});
