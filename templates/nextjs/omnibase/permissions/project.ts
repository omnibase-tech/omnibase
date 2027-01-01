import { Tenant, User } from "./tenants";
import type { Context, Namespace } from "./types";

export class Project implements Namespace {
	related: {
		/** @hidden */
		tenant: Tenant[];
		can_view: User[];
		can_update: User[];
		can_delete: User[];
	};

	permits = {
		view: (ctx: Context): boolean =>
			this.related.can_view.includes(ctx.subject) ||
			this.related.tenant.traverse((t) => t.permits.view_project(ctx)),

		update: (ctx: Context): boolean =>
			this.related.can_update.includes(ctx.subject) ||
			this.related.tenant.traverse((t) => t.permits.update_project(ctx)),

		delete: (ctx: Context): boolean =>
			this.related.can_delete.includes(ctx.subject) ||
			this.related.tenant.traverse((t) => t.permits.delete_project(ctx)),
	};
}
