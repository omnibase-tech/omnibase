export const API_IMAGE = "ghcr.io/omnibase-tech/api";

export const VERSION_REPOS: Record<string, string> = {
	api: API_IMAGE,
};

export const VERSION_IMAGES: Record<string, string> = {
	auth: "oryd/kratos",
	api: API_IMAGE,
	perm: "oryd/keto",
	postgrest: "postgrest/postgrest",
};

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)$/;

export function latestSemverTag(tags: string[]): string | null {
	let best: number[] | null = null;
	let bestTag: string | null = null;
	for (const tag of tags) {
		const match = SEMVER.exec(tag);
		if (!match) continue;
		const parts = match.slice(1).map(Number);
		if (!best || compare(parts, best) > 0) {
			best = parts;
			bestTag = tag;
		}
	}
	return bestTag;
}

function compare(a: number[], b: number[]): number {
	for (let i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) return a[i] - b[i];
	}
	return 0;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

const GHCR_PREFIX = "ghcr.io/";

async function fetchImageTags(
	repo: string,
	fetchFn: FetchFn,
): Promise<string[]> {
	if (repo.startsWith(GHCR_PREFIX)) {
		const imagePath = repo.slice(GHCR_PREFIX.length);
		const tokenRes = await fetchFn(
			`https://ghcr.io/token?service=ghcr.io&scope=repository:${imagePath}:pull`,
			{ signal: AbortSignal.timeout(10_000) },
		);
		if (!tokenRes.ok) return [];
		const { token } = (await tokenRes.json()) as { token?: string };
		if (!token) return [];
		const res = await fetchFn(`https://ghcr.io/v2/${imagePath}/tags/list`, {
			headers: { Authorization: `Bearer ${token}` },
			signal: AbortSignal.timeout(10_000),
		});
		if (!res.ok) return [];
		const body = (await res.json()) as { tags?: string[] };
		return body.tags ?? [];
	}

	const res = await fetchFn(
		`https://hub.docker.com/v2/repositories/${repo}/tags?page_size=100&ordering=last_updated`,
		{ signal: AbortSignal.timeout(10_000) },
	);
	if (!res.ok) return [];
	const body = (await res.json()) as { results?: { name: string }[] };
	return (body.results ?? []).map((r) => r.name);
}

export async function fetchLatestVersions(
	fetchFn: FetchFn = fetch,
): Promise<Record<string, string>> {
	const entries = await Promise.all(
		Object.entries(VERSION_REPOS).map(async ([svc, repo]) => {
			try {
				const tag = latestSemverTag(await fetchImageTags(repo, fetchFn));
				return tag ? ([svc, tag] as const) : null;
			} catch {
				return null;
			}
		}),
	);
	return Object.fromEntries(entries.filter((e) => e !== null));
}

export function imageForVersion(
	service: string,
	version: string,
): string | null {
	if (service === "postgres") {
		return `postgres:${version}-alpine`;
	}
	const repo = VERSION_IMAGES[service];
	return repo ? `${repo}:${version}` : null;
}

export function pinVersionsInToml(
	toml: string,
	versions: Record<string, string>,
): string {
	const keys = Object.keys(versions);
	if (keys.length === 0) return toml;

	const block = /^(# )?\[versions\]\n((?:(?:# )?[\w-]+ = "[^"]*"\n?)*)/m;
	const match = block.exec(toml);
	if (!match) return toml;

	const existing = match[2]
		.split("\n")
		.filter(Boolean)
		.map((line) => line.replace(/^# /, ""));
	const merged: string[] = [];
	const seen = new Set<string>();
	for (const line of existing) {
		const key = line.split("=")[0]?.trim();
		if (!key) continue;
		seen.add(key);
		merged.push(
			`${key} = "${
				versions[key] ??
				line
					.slice(line.indexOf("=") + 1)
					.trim()
					.replace(/^"|"$/g, "")
			}"`,
		);
	}
	for (const key of keys) {
		if (!seen.has(key)) merged.push(`${key} = "${versions[key]}"`);
	}
	const pinned = ["[versions]", ...merged].join("\n");
	return toml.replace(block, (full) =>
		full.endsWith("\n") ? `${pinned}\n` : pinned,
	);
}
