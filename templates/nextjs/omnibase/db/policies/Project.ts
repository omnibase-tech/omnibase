import { can, definePolicy } from "@omnibase/cli/db/policies";
import { Project } from "../../permissions/project";
import { Tenant } from "../../permissions/tenants";
import type { Prisma } from "./generated";

definePolicy<Prisma.ProjectWhereInput>("Project", {
	select: {
		anon: { using: false },
		auth: { using: { id: can(Project, "view") } },
	},
	insert: {
		anon: { check: false },
		auth: { check: { tenant_id: can(Tenant, "create_project") } },
	},
	update: {
		anon: { using: false, check: false },
		auth: {
			using: { id: can(Project, "update") },
			check: { id: can(Project, "update") },
		},
	},
	delete: {
		anon: { using: false },
		auth: { using: { id: can(Project, "delete") } },
	},
});
