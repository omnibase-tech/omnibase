module.exports = {
	branches: ["main"],
	repositoryUrl: "https://github.com/omnibase-tech/omnibase.git",
	// biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release expands this placeholder
	tagFormat: "template-nextjs-v${version}",
	plugins: [
		[
			"semantic-release-commit-filter",
			{
				filterPaths: ["templates/nextjs"],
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
		[
			"@semantic-release/exec",
			{
				prepareCmd:
					// biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release expands this placeholder
					"node -e \"const fs=require('node:fs');const p='template.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));j.version='${nextRelease.version}';fs.writeFileSync(p,JSON.stringify(j,null,2)+'\\n');\" && tar -czf ../../template-nextjs.tar.gz --exclude=nextjs/.releaserc.cjs --exclude=nextjs/CHANGELOG.md --exclude=nextjs/node_modules --exclude=nextjs/.next --exclude=nextjs/.open-next --exclude=nextjs/.wrangler --exclude=nextjs/.bundle --exclude=nextjs/.env --exclude=nextjs/.env.local --exclude=nextjs/next-env.d.ts --exclude='nextjs/*.tsbuildinfo' --exclude=nextjs/omnibase/db/policies/generated -C .. nextjs",
			},
		],
		[
			"@semantic-release/git",
			{
				assets: ["template.json"],
				// biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release expands this placeholder
				message: "chore(template-nextjs): release ${nextRelease.version} [skip ci]",
			},
		],
		[
			"@semantic-release/github",
			{
				assets: [
					{
						path: "../../template-nextjs.tar.gz",
						name: "template-nextjs.tar.gz",
						label: "Next.js template",
					},
				],
			},
		],
	],
};
