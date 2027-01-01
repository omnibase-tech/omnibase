import { redirect } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getWorkspacePlan } from "@/lib/billing";
import { planLimitLabel } from "@/lib/plans";
import { createServerClient } from "@/lib/server";
import { protectedRoute } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspace";

export default async function NewProjectPage({
	searchParams,
}: {
	searchParams: Promise<{ error?: string }>;
}) {
	const { error } = await searchParams;
	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");
	const plan = await getWorkspacePlan(workspace.id);

	return (
		<div className="mx-auto max-w-xl space-y-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">New project</h1>
				<p className="text-sm text-muted-foreground">
					The {plan.name} plan includes {planLimitLabel(plan)}.
				</p>
			</div>
			<Card>
				<CardHeader>
					<CardTitle>Project details</CardTitle>
					<CardDescription>
						Projects are stored in Postgres and protected by RLS policies.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{error === "forbidden" && (
						<Alert variant="destructive">
							<AlertDescription>
								Only owners and admins can create projects.
							</AlertDescription>
						</Alert>
					)}
					<form
						action={async (formData) => {
							"use server";
							const name = formData.get("name")?.toString().trim();
							const description =
								formData.get("description")?.toString().trim() || null;
							if (!name) return;

							const workspace = await getActiveWorkspace();
							if (!workspace) redirect("/onboarding");
							const session = await protectedRoute("/auth/login");
							const plan = await getWorkspacePlan(workspace.id);

							const db = await createServerClient();
							const { count } = await db
								.from("projects")
								.select("id", { count: "exact", head: true });
							if ((count ?? 0) >= plan.projectLimit) {
								redirect("/billing?limit=reached");
							}

							const { data, error } = await db
								.from("projects")
								.insert({
									tenant_id: workspace.id,
									name,
									description,
									created_by: session.identity.id,
								})
								.select("id")
								.single();
							if (error?.code === "42501") redirect("/projects/new?error=forbidden");
							if (error) throw new Error(error.message);
							redirect(`/projects/${data.id}`);
						}}
						className="space-y-4"
					>
						<div className="space-y-2">
							<Label htmlFor="name">Name</Label>
							<Input id="name" name="name" placeholder="Website Redesign" required />
						</div>
						<div className="space-y-2">
							<Label htmlFor="description">Description</Label>
							<Textarea
								id="description"
								name="description"
								placeholder="What is this project about?"
							/>
						</div>
						<div className="flex items-center gap-2">
							<Button type="submit">Create project</Button>
							<Button asChild variant="outline">
								<a href="/projects">Cancel</a>
							</Button>
						</div>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
