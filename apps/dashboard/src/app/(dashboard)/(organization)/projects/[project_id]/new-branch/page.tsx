import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ProvisioningForm } from "@/components/provisioning-form";
import { cloudBranches, projectHref } from "@/lib/project-branches";
import { getProjectWithBranches } from "@/utils/get-project";

export const metadata: Metadata = {
	title: "New Branch | Omnibase",
	description: "Create the project's first cloud branch",
};

interface FirstBranchPageProps {
	params: Promise<{ project_id: string }>;
}

export default async function FirstBranchPage({
	params,
}: FirstBranchPageProps) {
	const { project_id } = await params;
	const project = await getProjectWithBranches(project_id);
	if (!project) notFound();
	if (cloudBranches(project.branches).length > 0) {
		redirect(projectHref(project_id, project.branches));
	}

	return (
		<div className="container mx-auto max-w-5xl px-4 py-10">
			<div className="mb-8">
				<h1 className="text-xl font-bold tracking-tight">Create New Branch</h1>
				<p className="text-muted-foreground">
					Create the first cloud branch for {project.name}.
				</p>
			</div>
			<Suspense fallback={null}>
				<ProvisioningForm
					mode="branch"
					projectId={project_id}
					projectName={project.name}
					firstBranch
				/>
			</Suspense>
		</div>
	);
}
