import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient, createServerClient } from "@/lib/server";
import { getActiveWorkspace } from "@/lib/workspace";

export default async function ProjectPage({
	params,
	searchParams,
}: {
	params: Promise<{ projectId: string }>;
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const { projectId } = await params;
	const search = await searchParams;
	const db = await createServerClient();
	const { data: project, error } = await db
		.from("projects")
		.select("*")
		.eq("id", projectId)
		.single();

	if (error || !project) notFound();

	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");

	const uploaded = search.uploaded === "1";

	return (
		<div className="space-y-6">
			<div className="flex items-start justify-between gap-4">
				<div className="space-y-1">
					<Link
						href="/projects"
						className="text-sm text-muted-foreground underline-offset-4 hover:underline"
					>
						← Projects
					</Link>
					<h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
					<p className="text-sm text-muted-foreground">
						{project.description || "No description"}
					</p>
				</div>
				<Badge variant="secondary">{project.status}</Badge>
			</div>

			<div className="grid gap-6 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Details</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2 text-sm">
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Project ID</span>
							<code className="max-w-[60%] truncate text-xs">{project.id}</code>
						</div>
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Workspace ID</span>
							<code className="max-w-[60%] truncate text-xs">
								{project.tenant_id}
							</code>
						</div>
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Created</span>
							<span>{new Date(project.created_at).toLocaleString()}</span>
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Upload a file</CardTitle>
						<CardDescription>
							Files upload under the tenant prefix:{" "}
							<code className="text-xs">
								{workspace.id}/projects/{projectId}/
							</code>
						</CardDescription>
					</CardHeader>
					<CardContent>
						<form
							action={async (formData) => {
								"use server";
								const file = formData.get("file");
								if (!(file instanceof File) || file.size === 0) return;

								const workspace = await getActiveWorkspace();
								if (!workspace) redirect("/onboarding");

								const omnibase = await createClient();
								const path = `${workspace.id}/projects/${projectId}/${file.name}`;
								const upload = await omnibase.storage.uploadFile({
									path,
									metadata: { project_id: projectId },
								});

								const response = await fetch(upload.uploadUrl, {
									method: "PUT",
									body: file,
									headers: {
										"Content-Type": file.type || "application/octet-stream",
									},
								});
								if (!response.ok) {
									throw new Error(`Upload failed (${response.status})`);
								}
								redirect(`/projects/${projectId}?uploaded=1`);
							}}
							className="space-y-4"
						>
							{uploaded && (
								<div className="rounded-md bg-success/10 px-3 py-2 text-sm text-success">
									File uploaded.
								</div>
							)}
							<div className="space-y-2">
								<Label htmlFor="file">File</Label>
								<Input id="file" name="file" type="file" required />
							</div>
							<Button type="submit" variant="outline">
								Upload
							</Button>
						</form>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
