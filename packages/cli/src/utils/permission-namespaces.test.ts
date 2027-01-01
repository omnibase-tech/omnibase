import { describe, expect, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	applyNamespaceFix,
	BASE_NAMESPACE_FILES,
	compareNamespaceSource,
	fetchBaseNamespaceFiles,
	findIgnoredRoles,
	fixNamespaceSource,
	type NamespaceFile,
	type NamespaceRequirement,
	permissionsGitRef,
	requirementsFromNamespaceFiles,
} from "./permission-namespaces";

const apiFile: NamespaceFile = {
	name: "tenants.ts",
	contents: `export class Tenant implements Namespace {
  related: {
    /**
     * @group Tenant Administration
     * @displayName Delete Tenant
     * @role owner
     */
    can_delete_tenant: User[];

    /**
     * @group User Management
     * @displayName Invite Users
     * @role owner
     */
    can_invite_user: User[];
  };

  permits = {
    delete_tenant: (ctx: Context): boolean =>
      this.related.can_delete_tenant.includes(ctx.subject),

    invite_user: (ctx: Context): boolean =>
      this.related.can_invite_user.includes(ctx.subject),
  };
}
`,
};

const requirement: NamespaceRequirement = {
	namespace: "Tenant",
	file: "tenants.ts",
	relations: ["can_delete_tenant", "can_invite_user"],
	permits: ["delete_tenant", "invite_user"],
};

describe("compareNamespaceSource", () => {
	test("reports missing relations and permits but ignores extras", () => {
		const source = `export class Tenant implements Namespace {
  related: {
    can_invite_user: User[];
  };
  permits = {
    invite_user: (ctx: Context): boolean => true,
    custom: (ctx: Context): boolean => true,
  };
}`;

		const comparison = compareNamespaceSource(requirement, source);
		expect(comparison.missingClass).toBe(false);
		expect(comparison.missingRelations).toEqual(["can_delete_tenant"]);
		expect(comparison.missingPermits).toEqual(["delete_tenant"]);
	});

	test("reports a missing class", () => {
		const comparison = compareNamespaceSource(
			requirement,
			"export class Other {}",
		);
		expect(comparison.missingClass).toBe(true);
	});
});

describe("fixNamespaceSource", () => {
	test("inserts missing members without removing existing ones", () => {
		const source = `export class Tenant implements Namespace {
  related: {
    can_invite_user: User[]
  };
  permits = {
    invite_user: (ctx: Context): boolean => true,
    custom: (ctx: Context): boolean => true
  };
}`;

		const fixed = fixNamespaceSource(source, requirement, apiFile);
		expect(fixed).toContain("custom: (ctx: Context): boolean => true");
		expect(fixed).toContain("can_delete_tenant: User[];");
		expect(fixed).toContain(
			"this.related.can_delete_tenant.includes(ctx.subject)",
		);

		const comparison = compareNamespaceSource(requirement, fixed);
		expect(comparison.missingClass).toBe(false);
		expect(comparison.missingRelations).toEqual([]);
		expect(comparison.missingPermits).toEqual([]);
	});

	test("adds a class-level permits block when the class has none", () => {
		const source = `export class Tenant implements Namespace {
  related: {
    can_delete_tenant: User[];
    can_invite_user: User[];
  };
}`;

		const fixed = fixNamespaceSource(source, requirement, apiFile);
		expect(fixed).toContain("permits = {");
		expect(fixed).toContain("delete_tenant: (ctx: Context): boolean =>");

		const comparison = compareNamespaceSource(requirement, fixed);
		expect(comparison.missingPermits).toEqual([]);
	});

	test("adds a class-level related block when the class has none", () => {
		const source = `export class Tenant implements Namespace {
  permits = {
    delete_tenant: (ctx: Context): boolean => true,
    invite_user: (ctx: Context): boolean => true,
  };
}`;

		const fixed = fixNamespaceSource(source, requirement, apiFile);
		expect(fixed).toContain("related: {");
		expect(fixed).toContain("can_delete_tenant: User[];");

		const comparison = compareNamespaceSource(requirement, fixed);
		expect(comparison.missingRelations).toEqual([]);
	});

	test("is a no-op when every member already exists", () => {
		const fixed = fixNamespaceSource(apiFile.contents, requirement, apiFile);
		expect(fixed).toBe(apiFile.contents);
	});

	test("appends a class when the namespace is missing", () => {
		const fixed = fixNamespaceSource(
			"export class Other {}\n",
			requirement,
			apiFile,
		);
		expect(fixed).toContain("export class Other {}");
		expect(fixed).toContain("export class Tenant implements Namespace");

		const comparison = compareNamespaceSource(requirement, fixed);
		expect(comparison.missingClass).toBe(false);
		expect(comparison.missingRelations).toEqual([]);
		expect(comparison.missingPermits).toEqual([]);
	});
});

describe("permissionsGitRef", () => {
	test("maps API versions to release tags", () => {
		expect(permissionsGitRef("0.25.2")).toBe("api-v0.25.2");
		expect(permissionsGitRef("v0.25.2")).toBe("api-v0.25.2");
	});

	test("falls back to main when the API version is unresolved", () => {
		expect(permissionsGitRef("latest")).toBe("main");
	});
});

describe("fetchBaseNamespaceFiles", () => {
	test("knows every namespace file the API ships", () => {
		const shipped = readdirSync(
			join(import.meta.dir, "../../../../apps/api/permissions"),
		)
			.filter((name) => name.endsWith(".ts"))
			.sort();
		expect(BASE_NAMESPACE_FILES).toEqual(shipped);
	});

	test("downloads the files at the API tag and skips ones it doesn't have", async () => {
		const base =
			"https://raw.githubusercontent.com/omnibase-tech/omnibase/api-v0.25.2/apps/api/permissions";
		const files = await fetchBaseNamespaceFiles("0.25.2", async (url) => {
			if (url === `${base}/tenants.ts`) return new Response("tenant source");
			if (url === `${base}/types.ts`) return new Response("types source");
			return new Response("not found", { status: 404 });
		});

		expect(files).toEqual([
			{ name: "tenants.ts", contents: "tenant source" },
			{ name: "types.ts", contents: "types source" },
		]);
	});

	test("fails when the API version has no namespace files", async () => {
		await expect(
			fetchBaseNamespaceFiles(
				"9.9.9",
				async () => new Response("missing", { status: 404 }),
			),
		).rejects.toThrow("No permission namespaces found for api 9.9.9");
	});
});

describe("requirementsFromNamespaceFiles", () => {
	test("derives required relations and permits from API namespace files", () => {
		const requirements = requirementsFromNamespaceFiles([
			apiFile,
			{ name: "types.ts", contents: "export type Context = {};\n" },
		]);

		expect(requirements.files).toHaveLength(2);
		expect(requirements.namespaces).toEqual([requirement]);
	});

	test("fixes existing namespace files while writing missing ones", () => {
		const root = mkdtempSync(join(tmpdir(), "omni-permissions-init-"));
		try {
			const dir = join(root, "omnibase", "permissions");
			mkdirSync(dir, { recursive: true });
			writeFileSync(
				join(dir, "tenants.ts"),
				`export class Tenant implements Namespace {
  related: {
    can_invite_user: User[];
  };
  permits = {
    invite_user: (ctx: Context): boolean => true,
  };
}
`,
			);
			const requirements = requirementsFromNamespaceFiles([apiFile]);
			const result = applyNamespaceFix(root, requirements);

			expect(result.written).toEqual([]);
			expect(result.fixed).toEqual(["Tenant"]);
			const fixed = readFileSync(join(dir, "tenants.ts"), "utf-8");
			expect(fixed).toContain("can_delete_tenant: User[];");
			expect(fixed).toContain("delete_tenant: (ctx: Context): boolean =>");
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

describe("findIgnoredRoles", () => {
	const file = (namespace: string, tag: string) => ({
		name: "test.ts",
		contents: `export class ${namespace} implements Namespace {
	related: {
		/**
		 * @group Tasks
		 * ${tag}
		 */
		can_delete_task: User[];
	};
}`,
	});

	test("finds role tags outside the Tenant class", () => {
		expect(
			findIgnoredRoles([
				file("Tenant", "@role owner"),
				file("Task", "@role owner"),
				file("Project", "@displayName Delete"),
			]),
		).toEqual(["Task#can_delete_task"]);
	});
});
