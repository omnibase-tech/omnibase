import { input } from "@inquirer/prompts";
import type { Command } from "commander";
import { createProfileClient } from "../utils/api-client";
import { loadConfig } from "../utils/config";
import { findOmnibaseRoot } from "../utils/environment";
import { handleCommandError } from "../utils/errors";
import { logger } from "../utils/logger";

export interface ProjectSummary {
	id: string;
	name: string;
	slug: string;
	has_cloud_branch?: boolean;
}

export function pickProject(
	projects: ProjectSummary[],
	ref: string,
): ProjectSummary {
	const exact = projects.find(
		(project) => project.id === ref || project.slug === ref,
	);
	if (exact) return exact;

	const named = projects.filter((project) => project.name === ref);
	if (named.length > 1) {
		throw new Error(
			`More than one project is called '${ref}'. Use its slug instead: ${named
				.map((project) => project.slug)
				.join(", ")}`,
		);
	}
	if (!named[0]) throw new Error(`Project '${ref}' not found`);
	return named[0];
}

export function projectLocation(project: ProjectSummary): string {
	if (project.has_cloud_branch === undefined) return "";
	return project.has_cloud_branch ? "cloud" : "local only";
}

function currentProjectId(): string | undefined {
	try {
		return loadConfig(findOmnibaseRoot()).project_id;
	} catch {
		return undefined;
	}
}

async function fetchProjects(): Promise<ProjectSummary[]> {
	const response = await createProfileClient().get("/api/v1/projects");
	return Array.isArray(response.data) ? response.data : [];
}

async function projectList(options: { json?: boolean }): Promise<void> {
	const projects = await fetchProjects();
	if (options.json) {
		logger.log(JSON.stringify(projects));
		return;
	}
	if (projects.length === 0) {
		logger.log("No projects yet. Run 'omnibase init' to create one.");
		return;
	}
	const current = currentProjectId();
	for (const project of projects) {
		const notes = [
			projectLocation(project),
			project.id === current ? "this folder" : "",
		].filter(Boolean);
		logger.log(
			`${project.name} (${project.slug})${notes.length > 0 ? ` - ${notes.join(", ")}` : ""}`,
		);
		logger.log(`  ${project.id}`);
	}
}

async function projectDelete(
	ref: string,
	options: { yes?: boolean },
): Promise<void> {
	const project = pickProject(await fetchProjects(), ref);

	if (!options.yes) {
		if (!process.stdin.isTTY || !process.stdout.isTTY) {
			throw new Error("Pass --yes to delete a project without a prompt.");
		}
		logger.warn(
			`This deletes ${project.name} (${project.slug}) and all of its branches, databases, files, and workers. It can't be undone.`,
		);
		const typed = await input({
			message: `Type ${project.slug} to confirm:`,
		});
		if (typed.trim() !== project.slug) {
			throw new Error("That didn't match, so nothing was deleted.");
		}
	}

	logger.start(`Deleting ${project.name}...`);
	await createProfileClient().delete(`/api/v1/projects/${project.id}`);
	logger.succeed(`Deleting ${project.name}. This finishes in the background.`);
	if (project.id === currentProjectId()) {
		logger.log(
			"Remove project_id from omnibase/omnibase.toml before you create a new project here.",
		);
	}
}

export function addProjectCommands(program: Command): void {
	const project = program
		.command("project")
		.summary("Manage projects")
		.description(
			"List and delete the projects in your organization.\n\n" +
				"`omnibase init` creates a project, and `omnibase branch new` puts it " +
				"in the cloud.",
		);

	project
		.command("list")
		.summary("List your projects")
		.description(
			"List every project in the organization you're logged in to, and whether " +
				"it has a cloud branch or is local only.\n\n" +
				"The project this folder is connected to is marked `this folder`.\n\n" +
				"```bash\n" +
				"omnibase project list\n" +
				"omnibase project list --json\n" +
				"```",
		)
		.option("--json", "Print the projects as JSON")
		.action(async (options) => {
			try {
				await projectList(options);
			} catch (error) {
				await handleCommandError(error);
			}
		});

	project
		.command("rm <project>")
		.alias("delete")
		.summary("Delete a project")
		.description(
			"Delete a project by name, slug, or ID.\n\n" +
				"This is destructive: every branch in the project is deleted, with its " +
				"database, files, and workers. You're asked to type the project's slug " +
				"first. `--yes` skips that, which scripts need.\n\n" +
				"Your API key needs the Delete Projects permission.\n\n" +
				"```bash\n" +
				"omnibase project rm my-app\n" +
				"omnibase project rm precisely-sought-leopard --yes\n" +
				"```",
		)
		.option("--yes", "Delete without asking")
		.action(async (ref, options) => {
			try {
				await projectDelete(ref, options);
			} catch (error) {
				await handleCommandError(error);
			}
		});
}
