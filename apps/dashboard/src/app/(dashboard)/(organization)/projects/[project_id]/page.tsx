import { CloudUpload, ExternalLink, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProjectIcon } from "@/components/project-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { cloudBranches, projectHref } from "@/lib/project-branches";
import { getProjectWithBranches } from "@/utils/get-project";

export const metadata: Metadata = {
	title: "Project | Omnibase",
};

interface ProjectPageProps {
	params: Promise<{ project_id: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
	const { project_id } = await params;
	const project = await getProjectWithBranches(project_id);
	if (!project) notFound();
	if (cloudBranches(project.branches).length > 0) {
		redirect(projectHref(project_id, project.branches));
	}

	const stripeBranches = project.branches.filter(
		(branch) => branch.type === "local" && branch.stripe_account_id,
	);

	return (
		<div className="max-w-5xl my-4 md:my-8 mx-auto">
			<div className="mx-4 md:mx-16 space-y-4">
				<div>
					<div className="flex items-center gap-2">
						<h1 className="text-xl font-bold tracking-tight">{project.name}</h1>
						<Badge variant="secondary">
							<ProjectIcon cloud={false} className="h-3 w-3" />
							Local only
						</Badge>
					</div>
					<p className="text-muted-foreground">
						This project runs on your computer. Create a branch to put it
						online.
					</p>
				</div>

				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<CloudUpload className="h-4 w-4" />
							Put it in the cloud
						</CardTitle>
						<CardDescription>
							A branch gives your project its own database, auth, storage, and
							API. You can also run <code>omnibase branch new</code> in your
							project folder.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Button asChild>
							<Link href={`/projects/${project_id}/new-branch`}>
								<Plus className="h-4 w-4" />
								New branch
							</Link>
						</Button>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Stripe</CardTitle>
						<CardDescription>
							{stripeBranches.length > 0
								? "Your local app uses a Stripe test account, so no real money moves."
								: "Run omnibase start and choose Omnibase Cloud for Stripe to get a test account."}
						</CardDescription>
					</CardHeader>
					{stripeBranches.length > 0 && (
						<CardContent className="space-y-2">
							{stripeBranches.map((branch) => (
								<Button
									key={branch.id}
									asChild
									variant="outline"
									className="flex w-full justify-between py-6!"
								>
									<a
										href={`https://dashboard.stripe.com/test/${branch.stripe_account_id}`}
										target="_blank"
										rel="noopener noreferrer"
									>
										<span>Open Stripe for {branch.name}</span>
										<ExternalLink className="h-3 w-3" />
									</a>
								</Button>
							))}
						</CardContent>
					)}
				</Card>
			</div>
		</div>
	);
}
