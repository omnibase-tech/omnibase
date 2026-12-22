import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createServerClient } from "@/lib/server";
import { getActiveWorkspace } from "@/lib/workspace";
import { deleteProjectFile, downloadProjectFile, uploadProjectFile } from "./actions";

export default async function ProjectPage({
	params,
	searchParams,
}: {
	params: Promise<{ projectId: string }>;
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const { projectId } = await params;
	const search = await searchParams;
	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");

	const db = await createServerClient();
	const { data: project, error } = await db
		.from("projects")
		.select("*")
		.eq("id", projectId)
		.single();

	if (error || !project) notFound();

	const prefix = `${workspace.id}/projects/${projectId}/`;
	const { data: files, error: filesError } = await db
		.schema("storage")
		.from("objects")
		.select("id, path, created_at")
		.like("path", `${prefix}%`)
		.order("created_at", { ascending: false });

	const projectFiles = files ?? [];
	const uploaded = search.uploaded === "1";
	const deleted = search.deleted === "1";
	const uploadFailed = typeof search.upload_error === "string";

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
							<code className="text-xs">{prefix}</code>
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						{uploaded && (
							<Alert variant="success">
								<AlertDescription>File uploaded.</AlertDescription>
							</Alert>
						)}
						{deleted && (
							<Alert variant="success">
								<AlertDescription>File deleted.</AlertDescription>
							</Alert>
						)}
						{uploadFailed && (
							<Alert variant="destructive">
								<AlertDescription>
									Upload failed. A file with this name may already exist.
								</AlertDescription>
							</Alert>
						)}
						<form action={uploadProjectFile} className="space-y-4">
							<input type="hidden" name="projectId" value={projectId} />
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

			<Card>
				<CardHeader>
					<CardTitle>Files</CardTitle>
					<CardDescription>
						Uploaded files are stored per workspace and protected by per-object
						permissions.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{filesError ? (
						<p className="text-sm text-destructive">Could not load files.</p>
					) : projectFiles.length === 0 ? (
						<p className="text-sm text-muted-foreground">No files uploaded yet.</p>
					) : (
						<div className="rounded-lg border">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Name</TableHead>
										<TableHead>Uploaded</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{projectFiles.map((file) => (
										<TableRow key={file.id}>
											<TableCell className="font-medium">
												{file.path.slice(prefix.length)}
											</TableCell>
											<TableCell className="text-muted-foreground">
												{new Date(file.created_at).toLocaleString()}
											</TableCell>
											<TableCell>
												<div className="flex justify-end gap-2">
													<form action={downloadProjectFile}>
														<input type="hidden" name="projectId" value={projectId} />
														<input type="hidden" name="path" value={file.path} />
														<Button type="submit" variant="outline" size="sm">
															Download
														</Button>
													</form>
													<form action={deleteProjectFile}>
														<input type="hidden" name="projectId" value={projectId} />
														<input type="hidden" name="path" value={file.path} />
														<Button type="submit" variant="destructive" size="sm">
															Delete
														</Button>
													</form>
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
