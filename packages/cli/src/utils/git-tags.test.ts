import { describe, expect, test } from "bun:test";
import { fetchGitTags } from "./git-tags";

const SHA = "0123456789012345678901234567890123456789";

describe("fetchGitTags", () => {
	test("lists matching tags without GitHub's rate-limited API", async () => {
		let requested = "";
		const tags = await fetchGitTags("owner/repo", "api-v", async (url) => {
			requested = url;
			return new Response(
				[
					"001e# service=git-upload-pack",
					`00000155${SHA} HEAD\0multi_ack symref=HEAD:refs/heads/main`,
					`003d${SHA} refs/heads/api-v9.9.9`,
					`003e${SHA} refs/tags/api-v0.1.0`,
					`0041${SHA} refs/tags/api-v0.1.0^{}`,
					`003e${SHA} refs/tags/cli-v0.1.0`,
					"0000",
				].join("\n"),
			);
		});

		expect(tags).toEqual(["api-v0.1.0"]);
		expect(requested).toBe(
			"https://github.com/owner/repo.git/info/refs?service=git-upload-pack",
		);
	});

	test("fails when the tags can't be read", async () => {
		await expect(
			fetchGitTags(
				"owner/repo",
				"api-v",
				async () => new Response("", { status: 503 }),
			),
		).rejects.toThrow("Failed to list tags of owner/repo (503)");
	});
});
