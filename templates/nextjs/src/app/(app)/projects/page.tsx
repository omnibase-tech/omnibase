import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { planLimitLabel } from "@/lib/plans";
import { createServerClient } from "@/lib/server";
import { getWorkspacePlan } from "@/lib/billing";
import { getActiveWorkspace } from "@/lib/workspace";

export default async function ProjectsPage() {
	const workspace = await getActiveWorkspace();
	const db = await createServerClient();
	const { data: projects, error } = await db
		.from("projects")
		.select("id, name, description, status, created_at")
		.order("created_at", { ascending: false });

	const list = error ? [] : (projects ?? []);
	const plan = workspace ? await getWorkspacePlan(workspace.id) : null;

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
					<p className="text-sm text-muted-foreground">
						Projects are scoped to your active workspace by row-level security.
					</p>
				</div>
				<Button asChild>
					<Link href="/projects/new">New project</Link>
				</Button>
			</div>

			{plan && (
				<div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
					<Badge variant="outline">{plan.name} plan</Badge>
					<span>
						{list.length} of {planLimitLabel(plan)} used
					</span>
					<Link href="/billing" className="underline-offset-4 hover:underline">
						Manage plan
					</Link>
				</div>
			)}

			{error ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
					Could not load projects. Make sure your schema migrations have been
					applied.
				</div>
			) : list.length === 0 ? (
				<div className="rounded-md border border-dashed p-12 text-center">
					<p className="font-medium">No projects yet</p>
					<p className="mt-1 text-sm text-muted-foreground">
						Create your first project to see the CRUD flow.
					</p>
					<Button asChild className="mt-4" variant="outline">
						<Link href="/projects/new">New project</Link>
					</Button>
				</div>
			) : (
				<div className="rounded-lg border bg-background">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Description</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Created</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{list.map((project) => (
								<TableRow key={project.id}>
									<TableCell className="font-medium">
										<Link
											href={`/projects/${project.id}`}
											className="underline-offset-4 hover:underline"
										>
											{project.name}
										</Link>
									</TableCell>
									<TableCell className="max-w-md truncate text-muted-foreground">
										{project.description || "—"}
									</TableCell>
									<TableCell>
										<Badge variant="secondary">{project.status}</Badge>
									</TableCell>
									<TableCell className="text-muted-foreground">
										{new Date(project.created_at).toLocaleDateString()}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			)}
		</div>
	);
}
