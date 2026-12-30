import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as tar from "tar";
import { logger } from "./logger";

export const TEMPLATE_REPOSITORY = "omnibase-tech/omnibase";

export interface TemplateInfo {
	name: string;
	label: string;
	description: string;
	tag: string;
	version: string;
}

export interface TemplateSelection {
	name: string;
	ref?: string;
}

export interface TemplateSelectionOptions {
	template?: string;
	ref?: string;
	yes?: boolean;
	interactive?: boolean;
	fetchTemplatesFn?: typeof fetchTemplates;
	selectFn?: (options: {
		message: string;
		choices: Array<{ name: string; value: string }>;
	}) => Promise<string>;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

const TEMPLATE_TAG_PATTERN = /^template-(.+)-v(\d+\.\d+\.\d+)$/;
const ARCHIVE_TIMEOUT_MS = 60_000;

export function parseTemplateTag(
	tag: string,
): { name: string; version: string } | null {
	const match = TEMPLATE_TAG_PATTERN.exec(tag);
	if (!match) return null;
	return { name: match[1], version: match[2] };
}

export function templateArchiveName(name: string): string {
	return `template-${name}.tar.gz`;
}

export function templateAssetUrl(name: string, tag: string): string {
	return `https://github.com/${TEMPLATE_REPOSITORY}/releases/download/${tag}/${templateArchiveName(name)}`;
}

export function templateRefArchiveUrl(ref: string): string {
	return `https://codeload.github.com/${TEMPLATE_REPOSITORY}/tar.gz/${encodeURIComponent(ref)}`;
}

function formatTemplateLabel(name: string): string {
	return name
		.split(/[-_]/)
		.filter(Boolean)
		.map((part) => `${part[0].toUpperCase()}${part.slice(1)}`)
		.join(" ");
}

function compareVersions(a: string, b: string): number {
	const left = a.split(".").map(Number);
	const right = b.split(".").map(Number);
	for (let i = 0; i < left.length; i++) {
		if (left[i] !== right[i]) return left[i] - right[i];
	}
	return 0;
}

export function latestTemplateTags(
	tags: string[],
): Map<string, { tag: string; version: string }> {
	const latest = new Map<string, { tag: string; version: string }>();
	for (const tag of tags) {
		const parsed = parseTemplateTag(tag);
		if (!parsed) continue;
		const current = latest.get(parsed.name);
		if (!current || compareVersions(parsed.version, current.version) > 0) {
			latest.set(parsed.name, { tag, version: parsed.version });
		}
	}
	return latest;
}

async function fetchTemplateMetadata(
	name: string,
	tag: string,
	fetchFn: FetchFn,
): Promise<{ label: string; description: string }> {
	const fallback = { label: formatTemplateLabel(name), description: "" };
	try {
		const res = await fetchFn(
			`https://raw.githubusercontent.com/${TEMPLATE_REPOSITORY}/${tag}/templates/${name}/template.json`,
			{ signal: AbortSignal.timeout(10_000) },
		);
		if (!res.ok) return fallback;
		const meta = (await res.json()) as {
			label?: string;
			description?: string;
		};
		return {
			label: meta.label || fallback.label,
			description: meta.description || "",
		};
	} catch {
		return fallback;
	}
}

export async function fetchTemplates(
	fetchFn: FetchFn = fetch,
): Promise<TemplateInfo[]> {
	const refs: Array<{ ref?: string }> = [];
	for (let page = 1; page <= 20; page++) {
		const res = await fetchFn(
			`https://api.github.com/repos/${TEMPLATE_REPOSITORY}/git/matching-refs/tags/template-?per_page=100&page=${page}`,
			{
				headers: { Accept: "application/vnd.github+json" },
				signal: AbortSignal.timeout(10_000),
			},
		);
		if (!res.ok) {
			throw new Error(
				res.status === 403 || res.status === 429
					? "GitHub is limiting template lookups from your network. Try again later, or pass --ref main to skip the lookup."
					: `Failed to list templates (${res.status})`,
			);
		}
		const pageRefs = (await res.json()) as Array<{ ref?: string }>;
		refs.push(...pageRefs);
		if (pageRefs.length < 100) break;
	}

	const tags = refs
		.map((entry) => entry.ref?.replace(/^refs\/tags\//, ""))
		.filter((tag): tag is string => Boolean(tag));

	const latest = latestTemplateTags(tags);
	const templates = await Promise.all(
		[...latest.entries()].map(async ([name, { tag, version }]) => {
			const metadata = await fetchTemplateMetadata(name, tag, fetchFn);
			return {
				name,
				label: metadata.label,
				description: metadata.description,
				tag,
				version,
			};
		}),
	);

	return templates.sort((a, b) => a.name.localeCompare(b.name));
}

export async function selectTemplate(
	options: TemplateSelectionOptions,
): Promise<TemplateSelection | null> {
	let template = options.template?.trim() || undefined;
	const ref = options.ref?.trim() || undefined;

	if (ref && !template) {
		const parsed = parseTemplateTag(ref);
		if (!parsed) {
			throw new Error("--ref requires --template <name>");
		}
		template = parsed.name;
	}

	if (template) {
		return ref ? { name: template, ref } : { name: template };
	}

	const interactive =
		options.interactive ?? Boolean(process.stdin.isTTY && process.stdout.isTTY);
	if (options.yes || !interactive || !options.selectFn) {
		return null;
	}

	let templates: TemplateInfo[] = [];
	try {
		const fetchTemplatesFn = options.fetchTemplatesFn ?? fetchTemplates;
		templates = await fetchTemplatesFn();
	} catch (error) {
		logger.warn(
			`Could not load templates from GitHub (${error instanceof Error ? error.message : String(error)}); falling back to an empty project`,
		);
	}

	const choice = await options.selectFn({
		message: "Start from",
		choices: [
			{ name: "Empty project", value: "" },
			...templates.map((item) => ({
				name: `${item.label} (${item.name})`,
				value: item.name,
			})),
		],
	});

	return choice ? { name: choice } : null;
}

export async function downloadTemplateArchive(
	name: string,
	ref: string | undefined,
	fetchFn: FetchFn = fetch,
): Promise<{ bytes: Buffer; fromRefArchive: boolean }> {
	let url: string;
	let fromRefArchive = false;

	if (ref) {
		const parsed = parseTemplateTag(ref);
		if (parsed) {
			if (parsed.name !== name) {
				throw new Error(
					`Ref tag "${ref}" is for template "${parsed.name}", not "${name}"`,
				);
			}
			url = templateAssetUrl(name, ref);
		} else {
			url = templateRefArchiveUrl(ref);
			fromRefArchive = true;
		}
	} else {
		const templates = await fetchTemplates(fetchFn);
		const template = templates.find((item) => item.name === name);
		if (!template) {
			const available = templates.map((item) => item.name).join(", ");
			throw new Error(
				`Unknown template "${name}".${available ? ` Available: ${available}` : ""}`,
			);
		}
		url = templateAssetUrl(name, template.tag);
	}

	const res = await fetchFn(url, {
		signal: AbortSignal.timeout(ARCHIVE_TIMEOUT_MS),
	});
	if (!res.ok) {
		throw new Error(
			`Failed to download template "${name}" (${res.status}) from ${url}`,
		);
	}

	return { bytes: Buffer.from(await res.arrayBuffer()), fromRefArchive };
}

function shouldIncludeTemplateEntry(
	entryPath: string,
	name: string,
	fromRefArchive: boolean,
): boolean {
	const normalized = entryPath.replace(/^\.\//, "").replace(/\/+$/, "");
	const parts = normalized.split("/");
	if (parts.some((part) => part === "..")) return false;

	const base = parts[parts.length - 1];
	if (base === ".releaserc.cjs" || base === "CHANGELOG.md") return false;
	if (/^template-.+\.tar\.gz$/.test(base)) return false;

	if (fromRefArchive) {
		return parts.length > 3 && parts[1] === "templates" && parts[2] === name;
	}
	return parts.length > 1 && parts[0] === name;
}

export async function extractTemplateArchive({
	bytes,
	name,
	targetDir,
	fromRefArchive,
}: {
	bytes: Buffer;
	name: string;
	targetDir: string;
	fromRefArchive: boolean;
}): Promise<void> {
	const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "omnibase-template-"));
	const archivePath = path.join(tempDir, "template.tar.gz");
	try {
		fs.writeFileSync(archivePath, bytes);
		await tar.x({
			file: archivePath,
			cwd: targetDir,
			strip: fromRefArchive ? 3 : 1,
			preservePaths: false,
			filter: (entryPath) =>
				shouldIncludeTemplateEntry(entryPath, name, fromRefArchive),
		});
	} finally {
		fs.rmSync(tempDir, { recursive: true, force: true });
	}
}

export async function installTemplate({
	name,
	targetDir,
	ref,
	fetchFn = fetch,
}: {
	name: string;
	targetDir: string;
	ref?: string;
	fetchFn?: FetchFn;
}): Promise<void> {
	const { bytes, fromRefArchive } = await downloadTemplateArchive(
		name,
		ref,
		fetchFn,
	);
	await extractTemplateArchive({
		bytes,
		name,
		targetDir,
		fromRefArchive,
	});
}
