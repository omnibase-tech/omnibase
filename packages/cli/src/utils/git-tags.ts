type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export async function fetchGitTags(
	repository: string,
	prefix: string,
	fetchFn: FetchFn = fetch,
): Promise<string[]> {
	const res = await fetchFn(
		`https://github.com/${repository}.git/info/refs?service=git-upload-pack`,
		{ signal: AbortSignal.timeout(10_000) },
	);
	if (!res.ok) {
		throw new Error(`Failed to list tags of ${repository} (${res.status})`);
	}
	const refs = await res.text();
	return [...refs.matchAll(/ refs\/tags\/([^\s^]+)$/gm)]
		.map((match) => match[1])
		.filter((tag) => tag.startsWith(prefix));
}
