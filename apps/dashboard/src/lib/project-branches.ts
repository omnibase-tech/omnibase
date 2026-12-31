export interface ProjectBranch {
	name: string;
	type: string;
	status: string;
}

export function cloudBranches<T extends ProjectBranch>(branches: T[]): T[] {
	return branches.filter(
		(branch) => branch.type !== "local" && branch.status !== "deleted",
	);
}

export function projectHref(id: string, branches: ProjectBranch[]): string {
	const cloud = cloudBranches(branches);
	const branch =
		cloud.find((b) => b.name === "main") ??
		cloud.find((b) => b.status === "active") ??
		cloud[0];
	return branch
		? `/projects/${id}/${encodeURIComponent(branch.name)}/dashboard`
		: `/projects/${id}`;
}
