import type { Tenant, User } from "./tenants";
import type { Context, Namespace } from "./types";

export class Project implements Namespace {
	related: {
		/** @hidden */
		tenant: Tenant[];

		/**
		 * @group Projects
		 * @displayName View Projects
		 * @role owner
		 * @role admin
		 * @role member
		 */
		can_view_project: User[];

		/**
		 * @group Projects
		 * @displayName Create Projects
		 * @role owner
		 * @role admin
		 */
		can_create_project: User[];

		/**
		 * @group Projects
		 * @displayName Edit Projects
		 * @role owner
		 * @role admin
		 */
		can_edit_project: User[];

		/**
		 * @group Projects
		 * @displayName Delete Projects
		 * @role owner
		 * @role admin
		 */
		can_delete_project: User[];
	};

	permits = {
		view_project: (ctx: Context): boolean =>
			this.related.can_view_project.includes(ctx.subject),
		create_project: (ctx: Context): boolean =>
			this.related.can_create_project.includes(ctx.subject),
		edit_project: (ctx: Context): boolean =>
			this.related.can_edit_project.includes(ctx.subject),
		delete_project: (ctx: Context): boolean =>
			this.related.can_delete_project.includes(ctx.subject),
	};
}
