import { beforeEach, describe, expect, test } from "bun:test";
import type { BaseDMMF } from "@prisma/client/runtime/library";
import { can, clearRegistry, definePolicy } from "../policies";
import { objToSql, resolveAuth, takeCanUses } from "./compile";
import { generateRlsSql } from "./emit";
import { loadSchema } from "./schema";

class Tenant {
	related!: { can_create_project: object[] };
	permits = { create_project: () => true };
}
class Project {
	related!: { can_delete: object[] };
	permits = { delete: () => true };
}

const uuid = (name: string, extra = {}) => ({
	name,
	kind: "scalar",
	type: "String",
	nativeType: ["Uuid", []],
	...extra,
});
const text = (name: string) => ({ name, kind: "scalar", type: "String" });

beforeEach(() => {
	clearRegistry();
	takeCanUses();
	loadSchema({
		datamodel: {
			models: [
				{
					name: "Project",
					dbName: "projects",
					fields: [
						uuid("id", { isId: true }),
						uuid("tenant_id"),
						text("name"),
						{ name: "tasks", kind: "object", type: "Task" },
					],
				},
				{
					name: "Task",
					dbName: "tasks",
					fields: [
						uuid("id", { isId: true }),
						uuid("tenant_id"),
						uuid("project_id"),
						{
							name: "project",
							kind: "object",
							type: "Project",
							relationFromFields: ["project_id"],
							relationToFields: ["id"],
						},
					],
				},
				{
					name: "Page",
					dbName: "pages",
					fields: [{ ...text("slug"), isId: true }, text("title")],
				},
			],
		},
	} as unknown as BaseDMMF);
});

const sql = (filter: unknown, table: string, model: string) =>
	objToSql(resolveAuth(filter), table, model).replace(/\s+/g, " ");

describe("can()", () => {
	test("on a row's id: same team, and allowed by the team or on the row", () => {
		expect(sql({ id: can(Project, "delete") }, "projects", "Project")).toBe(
			"(projects.tenant_id::text = auth.active_tenant_id() AND ((SELECT auth.tenant_can('Project', 'delete')) OR projects.id IN (SELECT auth.allowed_uuids('Project', 'delete'))))",
		);
	});

	test("on Tenant: only the active team counts", () => {
		expect(
			sql({ tenant_id: can(Tenant, "create_project") }, "projects", "Project"),
		).toBe(
			"(projects.tenant_id::text = auth.active_tenant_id() AND (SELECT auth.can('Tenant', auth.active_tenant_id(), 'create_project')))",
		);
	});

	test("on a foreign key: the parent has to be in the team too", () => {
		expect(sql({ project_id: can(Project, "delete") }, "tasks", "Task")).toBe(
			"(tasks.tenant_id::text = auth.active_tenant_id() AND (((SELECT auth.tenant_can('Project', 'delete')) AND EXISTS (SELECT 1 FROM projects can_parent WHERE can_parent.id = tasks.project_id AND can_parent.tenant_id::text = auth.active_tenant_id())) OR tasks.project_id IN (SELECT auth.allowed_uuids('Project', 'delete'))))",
		);
	});

	test("on a table without tenant_id: only direct grants and stored links", () => {
		expect(sql({ slug: can(Project, "delete") }, "pages", "Page")).toBe(
			"pages.slug::text = ANY (ARRAY(SELECT auth.allowed_ids('Project', 'delete')))",
		);
	});

	test("combines with OR, NOT and functions", () => {
		const own = sql({ id: can(Project, "delete") }, "projects", "Project");
		expect(
			sql(
				(a: { userId: string }) => ({
					OR: [{ name: a.userId }, { id: can(Project, "delete") }],
				}),
				"projects",
				"Project",
			),
		).toBe(`( projects.name::text = auth.user_id() OR ${own} )`);
		expect(
			sql({ NOT: { id: can(Project, "delete") } }, "projects", "Project"),
		).toBe(`NOT ${own}`);
	});

	test("needs a column", () => {
		expect(() => sql(can(Project, "delete"), "projects", "Project")).toThrow(
			"needs a column",
		);
		expect(() =>
			sql({ tasks: can(Project, "delete") }, "projects", "Project"),
		).toThrow("isn't one");
	});

	test("remembers what was used, so names can be checked", () => {
		definePolicy<{ id?: string; OR?: object[] }>("Project", {
			delete: {
				anon: { using: false },
				auth: { using: { OR: [{ id: can(Project, "delete") }] } },
			},
		});
		generateRlsSql("Project");
		expect(takeCanUses()).toEqual([{ namespace: "Project", permit: "delete" }]);
	});

	test("names are type-checked", () => {
		// @ts-expect-error
		can(Project, "delet");
		// @ts-expect-error
		expect(() => can("Project", "delete")).toThrow("needs a class");
	});
});

test("NOT wraps the whole condition when it starts and ends with brackets", () => {
	expect(
		objToSql({ NOT: { OR: [{ a: 1 }, { b: 2 }], AND: [{ c: 3 }] } }, "t"),
	).toBe("NOT (( t.a = 1\n    OR t.b = 2 )\n    AND ( t.c = 3 ))");
});
