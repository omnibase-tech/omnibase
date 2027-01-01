import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import {
	buildPermissionModel,
	checkPermission,
	readNamespaceFiles,
} from "./rules";

const model = (...sources: string[]) =>
	buildPermissionModel(
		sources.map((contents, i) => ({ name: `${i}.ts`, contents })),
	);

const TENANT = `
export class User implements Namespace {}
export class Tenant implements Namespace {
	related: { can_delete_project: User[]; can_update_project: User[] };
	permits = {
		delete_project: (ctx: Context) => this.related.can_delete_project.includes(ctx.subject),
		update_project: (ctx: Context) => this.related.can_update_project.includes(ctx.subject),
	};
}`;

const PROJECT = `
export class Project implements Namespace {
	related: { tenant: Tenant[]; can_delete: User[]; blocked: User[] };
	permits = {
		delete: (ctx: Context): boolean =>
			this.related.can_delete.includes(ctx.subject) ||
			this.related.tenant.traverse((t) => t.permits.delete_project(ctx)),
		manage: (ctx) => { return this.permits.delete(ctx); },
		careful: (ctx) => this.related.can_delete.includes(ctx.subject) && !this.related.blocked.includes(ctx.subject),
		wrapped: (ctx) => this.permits.careful(ctx),
	};
}`;

describe("buildPermissionModel", () => {
	test("reads direct grants, links to the team and other permits", () => {
		const { rules } = model(TENANT, PROJECT);
		expect(rules.filter((r) => r.namespace === "Project")).toEqual([
			{
				namespace: "Project",
				permit: "delete",
				kind: "relation",
				source: "can_delete",
			},
			{
				namespace: "Project",
				permit: "delete",
				kind: "traverse",
				source: "tenant",
				via_permit: "delete_project",
				target: "Tenant",
			},
			{
				namespace: "Project",
				permit: "manage",
				kind: "permit",
				source: "delete",
			},
			{
				namespace: "Project",
				permit: "wrapped",
				kind: "permit",
				source: "careful",
			},
		]);
	});

	test("keeps every link made through the same relation", () => {
		const { rules } = model(
			TENANT,
			`class Doc implements Namespace {
				related: { tenant: (Tenant | Team)[] };
				permits = {
					edit: (ctx) =>
						this.related.tenant.traverse((t) => t.permits.delete_project(ctx)) ||
						this.related.tenant.traverse((t) => t.related.can_update_project.includes(ctx.subject)),
				};
			}`,
		);
		expect(
			rules
				.filter((r) => r.namespace === "Doc")
				.map((r) => `${r.target}#${r.via_permit}`),
		).toEqual([
			"Tenant#delete_project",
			"Team#delete_project",
			"Tenant#can_update_project",
			"Team#can_update_project",
		]);
	});

	test("only follows relations that can lead somewhere", () => {
		const { steps } = model(
			`class Folder implements Namespace {
				related: { member: (User | SubjectSet<Group, "members">)[]; parent: Folder[] };
				permits = {
					view: (ctx) =>
						this.related.member.includes(ctx.subject) ||
						this.related.parent.traverse((p) => p.permits.view(ctx)),
				};
			}`,
		);
		expect(steps.map((s) => `${s.namespace}#${s.relation}`).sort()).toEqual([
			"Folder#member",
			"Folder#view",
			"Group#members",
		]);
	});

	test("one unsupported permit doesn't stop the others", () => {
		const { unsupported } = model(TENANT, PROJECT);
		expect([...unsupported.keys()]).toEqual(["Project#careful"]);
	});

	test("supports every permit the API ships with", () => {
		const shipped = buildPermissionModel(
			readNamespaceFiles(
				join(import.meta.dir, "../../../../../apps/api/permissions"),
			),
		);
		expect(shipped.rules.length).toBeGreaterThan(0);
		expect([...shipped.unsupported]).toEqual([]);
	});
});

describe("checkPermission", () => {
	const permissions = model(TENANT, PROJECT);

	test("accepts permits and relations", () => {
		checkPermission(permissions, "Project", "delete");
		checkPermission(permissions, "Tenant", "can_delete_project");
	});

	test("names the mistake", () => {
		expect(() => checkPermission(permissions, "Project", "delet")).toThrow(
			'Project has no "delet"',
		);
		expect(() => checkPermission(permissions, "Task", "delete")).toThrow(
			"there is no Task class",
		);
	});

	test("rejects a permit that depends on an unsupported one", () => {
		expect(() => checkPermission(permissions, "Project", "wrapped")).toThrow(
			'Project.careful can\'t be used in a policy, because it uses "&&"',
		);
	});
});
