export type DeleteOrganizationSteps = {
	canDelete: () => Promise<boolean>;
	listActiveKeys: () => Promise<{ id: string }[]>;
	revokeKey: (id: string) => Promise<unknown>;
	listProjects: () => Promise<{ id: string }[]>;
	deleteProject: (id: string) => Promise<unknown>;
	deleteTenant: () => Promise<unknown>;
};

export async function deleteOrganization(
	steps: DeleteOrganizationSteps,
): Promise<string | null> {
	if (!(await steps.canDelete())) {
		return "You don't have permission to delete this organization.";
	}
	for (const key of await steps.listActiveKeys()) {
		await steps.revokeKey(key.id);
	}
	for (const project of await steps.listProjects()) {
		await steps.deleteProject(project.id);
	}
	await steps.deleteTenant();
	return null;
}
