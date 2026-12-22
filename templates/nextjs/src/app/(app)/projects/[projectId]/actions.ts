"use server";

import * as path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";
import { getActiveWorkspace } from "@/lib/workspace";

function projectPrefix(tenantId: string, projectId: string): string {
	return `${tenantId}/projects/${projectId}/`;
}

export async function uploadProjectFile(formData: FormData): Promise<never> {
	const projectId = formData.get("projectId")?.toString();
	const file = formData.get("file");
	if (!projectId || !(file instanceof File) || file.size === 0) {
		redirect(projectId ? `/projects/${projectId}` : "/projects");
	}

	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");

	const filename = path.posix.basename(file.name) || "file";
	const objectPath = `${projectPrefix(workspace.id, projectId)}${filename}`;
	const omnibase = await createClient();

	let upload: Awaited<ReturnType<typeof omnibase.storage.uploadFile>>;
	try {
		upload = await omnibase.storage.uploadFile({
			path: objectPath,
			metadata: { project_id: projectId },
		});
	} catch {
		redirect(`/projects/${projectId}?upload_error=1`);
	}

	let response: Response;
	try {
		response = await fetch(upload.uploadUrl, {
			method: "PUT",
			body: file,
			headers: {
				"Content-Type": file.type || "application/octet-stream",
			},
		});
	} catch {
		redirect(`/projects/${projectId}?upload_error=1`);
	}
	if (!response.ok) {
		redirect(`/projects/${projectId}?upload_error=1`);
	}

	revalidatePath(`/projects/${projectId}`);
	redirect(`/projects/${projectId}?uploaded=1`);
}

export async function downloadProjectFile(formData: FormData): Promise<never> {
	const projectId = formData.get("projectId")?.toString();
	const objectPath = formData.get("path")?.toString();
	if (!projectId || !objectPath) redirect("/projects");

	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");
	if (!objectPath.startsWith(projectPrefix(workspace.id, projectId))) {
		redirect(`/projects/${projectId}`);
	}

	const omnibase = await createClient();
	const download = await omnibase.storage.downloadFile({ path: objectPath });
	redirect(download.downloadUrl);
}

export async function deleteProjectFile(formData: FormData): Promise<never> {
	const projectId = formData.get("projectId")?.toString();
	const objectPath = formData.get("path")?.toString();
	if (!projectId || !objectPath) redirect("/projects");

	const workspace = await getActiveWorkspace();
	if (!workspace) redirect("/onboarding");
	if (!objectPath.startsWith(projectPrefix(workspace.id, projectId))) {
		redirect(`/projects/${projectId}`);
	}

	const omnibase = await createClient();
	await omnibase.storage.deleteObject({ path: objectPath });
	revalidatePath(`/projects/${projectId}`);
	redirect(`/projects/${projectId}?deleted=1`);
}
