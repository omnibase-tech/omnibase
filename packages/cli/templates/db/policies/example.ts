import { definePolicy } from "@omnibase/cli/db/policies";
import type { Prisma } from "./generated";

definePolicy<Prisma.ProjectWhereInput>("projects", {
	// `anon` is required on every operation. Use `false` to deny anonymous
	// access, or a fixed filter to allow it. `auth` can use the signed-in
	// user's tenant.
	select: {
		anon: { using: { published: true } },
		auth: { using: (a) => ({ tenant_id: a.tenantId }) },
	},
	insert: {
		anon: { check: false },
		auth: { check: (a) => ({ tenant_id: a.tenantId }) },
	},
	update: {
		anon: { using: false, check: false },
		auth: {
			using: (a) => ({ tenant_id: a.tenantId }),
			check: (a) => ({ tenant_id: a.tenantId }),
		},
	},
	delete: {
		anon: { using: false },
		auth: { using: (a) => ({ tenant_id: a.tenantId }) },
	},
});
