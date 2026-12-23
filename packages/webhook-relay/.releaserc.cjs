module.exports = {
	branches: ["main"],
	// biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release expands this placeholder
	tagFormat: "webhook-relay-v${version}",
	plugins: [
		[
			"semantic-release-commit-filter",
			{
				filterPaths: ["packages/webhook-relay"],
			},
		],
		[
			"@semantic-release/commit-analyzer",
			{
				preset: "angular",
				releaseRules: [
					{ type: "feat", release: "minor" },
					{ type: "fix", release: "patch" },
					{ type: "perf", release: "patch" },
					{ type: "refactor", release: "patch" },
					{ breaking: true, release: "major" },
				],
			},
		],
		"@semantic-release/release-notes-generator",
		["@semantic-release/changelog", { changelogFile: "CHANGELOG.md" }],
		[
			"@semantic-release/exec",
			{
				prepareCmd:
					// biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release expands this placeholder
					"npm pkg set version=${nextRelease.version}",
				publishCmd:
					// biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release expands this placeholder
					"cd ../.. && DOCKERFILE=packages/webhook-relay/Dockerfile DOCKER_BUILD_CONTEXT=. ./scripts/release-docker.sh ${nextRelease.version}",
			},
		],
		[
			"@semantic-release/git",
			{
				assets: ["CHANGELOG.md", "package.json"],
				message:
					// biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release expands this placeholder
					"chore(webhook-relay): release ${nextRelease.version} [skip ci]",
			},
		],
		"@semantic-release/github",
	],
};
