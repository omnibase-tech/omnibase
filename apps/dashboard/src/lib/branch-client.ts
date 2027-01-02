import "server-only";

import {
	Configuration,
	createClient as createOmnibaseClient,
} from "@omnibase/sdk";
import { fetchProjectSecretKey } from "@/app/(dashboard)/(project)/projects/[project_id]/[project_branch]/settings/actions";
import { getProjectBranch } from "@/utils/get-project";

export class BranchUnavailableError extends Error {}

export async function createBranchClient(
	projectId: string,
	branchName: string,
) {
	const branch = await getProjectBranch(projectId, branchName);
	if (!branch?.api_url) {
		throw new BranchUnavailableError("This branch isn't ready yet");
	}
	const key = await fetchProjectSecretKey(branch.id);
	if (!key.success) {
		throw new BranchUnavailableError(
			"You need permission to view this branch's API service key to manage its email",
		);
	}
	return createOmnibaseClient(
		new Configuration({
			basePath: branch.api_url,
			headers: { "X-Service-Key": key.serviceKey },
		}),
	);
}
