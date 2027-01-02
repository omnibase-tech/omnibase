export type DeleteOrganizationSteps = {
	canDelete: () => Promise<boolean>;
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
	for (const project of await steps.listProjects()) {
		await steps.deleteProject(project.id);
	}
	await steps.deleteTenant();
	return null;
}
