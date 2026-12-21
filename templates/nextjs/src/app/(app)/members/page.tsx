import { RoleCreator, UserInvite, UserViewer } from "@omnibase/shadcn";
import { createClient, createServerClient } from "@/lib/server";
import {
	createRole,
	inviteUser,
	removeMember,
	updateMemberRole,
	updateRole,
} from "./actions";

export default async function MembersPage() {
	const omnibase = await createClient();
	const [membersResponse, rolesResponse, definitionsResponse] =
		await Promise.all([
			omnibase.tenants.members.listTenantUsers().catch(() => []),
			omnibase.tenants.roles.listRoles().catch(() => []),
			omnibase.tenants.roles
				.listRoleDefinitions({ subject: "User" })
				.catch(() => []),
		]);

	const members = Array.isArray(membersResponse) ? membersResponse : [];
	const roles = Array.isArray(rolesResponse) ? rolesResponse : [];
	const definitions = Array.isArray(definitionsResponse)
		? definitionsResponse
		: [];
	const roleNames = roles.map((role) => role.roleName);
	const availableRoles =
		roleNames.length > 0 ? roleNames : ["owner", "admin", "member"];

	const db = await createServerClient();
	const { data: projects } = await db.from("projects").select("id, name");

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Members</h1>
				<p className="text-sm text-muted-foreground">
					Invite teammates and manage their roles in this workspace.
				</p>
			</div>

			<UserInvite roles={availableRoles} onInvite={inviteUser} />
			<UserViewer
				users={members}
				availableRoles={availableRoles}
				canEditUsers
				onRoleUpdate={updateMemberRole}
				onRemoveUser={removeMember}
			/>
			<RoleCreator
				definitions={definitions}
				roles={roles}
				namespaceMap={{
					project: (projects ?? []).map((project) => ({
						id: project.id,
						label: project.name,
					})),
				}}
				onRoleCreate={createRole}
				onRoleUpdate={updateRole}
			/>
		</div>
	);
}
