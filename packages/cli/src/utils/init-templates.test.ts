import { describe, expect, test } from "bun:test";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as tar from "tar";
import {
	downloadTemplateArchive,
	extractTemplateArchive,
	fetchTemplates,
	latestTemplateTags,
	parseTemplateTag,
	selectTemplate,
} from "./init-templates";

describe("template tag parsing", () => {
	test("parses template tags with hyphenated template names", () => {
		expect(parseTemplateTag("template-next-js-v1.2.3")).toEqual({
			name: "next-js",
			version: "1.2.3",
		});
	});

	test("ignores non-template and prerelease tags", () => {
		expect(parseTemplateTag("cli-v1.2.3")).toBeNull();
		expect(parseTemplateTag("template-nextjs-v1.2.3-rc.1")).toBeNull();
		expect(parseTemplateTag("template-nextjs")).toBeNull();
	});

	test("latestTemplateTags picks the highest semver per template", () => {
		const latest = latestTemplateTags([
			"template-nextjs-v0.9.0",
			"template-nextjs-v0.10.0",
			"template-nextjs-v0.2.1",
			"template-remix-v1.0.0",
			"cli-v2.0.0",
		]);
		expect(latest.get("nextjs")).toEqual({
			tag: "template-nextjs-v0.10.0",
			version: "0.10.0",
		});
		expect(latest.get("remix")).toEqual({
			tag: "template-remix-v1.0.0",
			version: "1.0.0",
		});
	});
});

describe("fetchTemplates", () => {
	test("discovers templates from prefix matching tags and reads metadata", async () => {
		const requested: string[] = [];
		const fakeFetch = async (url: string) => {
			requested.push(url);
			if (url.includes("/git/matching-refs/tags/template-")) {
				return new Response(
					JSON.stringify([
						{ ref: "refs/tags/template-nextjs-v0.1.0" },
						{ ref: "refs/tags/template-nextjs-v0.2.0" },
					]),
				);
			}
			if (url.includes("raw.githubusercontent.com")) {
				return new Response(
					JSON.stringify({
						label: "Next.js",
						description: "Starter",
					}),
				);
			}
			throw new Error(`unexpected url: ${url}`);
		};

		const templates = await fetchTemplates(fakeFetch as typeof fetch);
		expect(templates).toEqual([
			{
				name: "nextjs",
				label: "Next.js",
				description: "Starter",
				tag: "template-nextjs-v0.2.0",
				version: "0.2.0",
			},
		]);
		expect(
			requested.some((url) => url.includes("template-nextjs-v0.2.0")),
		).toBe(true);
	});

	test("falls back to formatted tag names when metadata is unavailable", async () => {
		const fakeFetch = async (url: string) => {
			if (url.includes("/git/matching-refs/")) {
				return new Response(
					JSON.stringify([{ ref: "refs/tags/template-next-js-v1.0.0" }]),
				);
			}
			return new Response("missing", { status: 404 });
		};
		const templates = await fetchTemplates(fakeFetch as typeof fetch);
		expect(templates[0]).toMatchObject({
			name: "next-js",
			label: "Next Js",
			description: "",
		});
	});
});

describe("selectTemplate", () => {
	test("non-interactive runs without --template fall back to Empty", async () => {
		const result = await selectTemplate({
			yes: false,
			interactive: false,
			fetchTemplatesFn: async () => {
				throw new Error("should not fetch");
			},
			selectFn: async () => {
				throw new Error("should not prompt");
			},
		});
		expect(result).toBeNull();
	});

	test("--yes without --template returns Empty", async () => {
		const result = await selectTemplate({
			yes: true,
			interactive: true,
			selectFn: async () => {
				throw new Error("should not prompt");
			},
		});
		expect(result).toBeNull();
	});

	test("explicit --template is returned without prompting", async () => {
		expect(
			await selectTemplate({
				template: "nextjs",
				interactive: true,
				selectFn: async () => {
					throw new Error("should not prompt");
				},
			}),
		).toEqual({ name: "nextjs" });
	});

	test("interactive prompt lists discovered templates", async () => {
		let seenChoices: Array<{ name: string; value: string }> = [];
		const result = await selectTemplate({
			interactive: true,
			fetchTemplatesFn: async () => [
				{
					name: "nextjs",
					label: "Next.js",
					description: "Starter",
					tag: "template-nextjs-v0.1.0",
					version: "0.1.0",
				},
			],
			selectFn: async (options) => {
				seenChoices = options.choices;
				return "nextjs";
			},
		});
		expect(result).toEqual({ name: "nextjs" });
		expect(seenChoices).toEqual([
			{ name: "Empty project", value: "" },
			{ name: "Next.js (nextjs)", value: "nextjs" },
		]);
	});

	test("--ref tag infers template name and requires a template for branches", async () => {
		expect(
			await selectTemplate({
				ref: "template-nextjs-v1.0.0",
				interactive: false,
			}),
		).toEqual({ name: "nextjs", ref: "template-nextjs-v1.0.0" });
		await expect(
			selectTemplate({ ref: "feature-branch", interactive: false }),
		).rejects.toThrow("--ref requires --template");
	});
});

describe("downloadTemplateArchive", () => {
	test("downloads the latest release asset for a template", async () => {
		let archiveUrl = "";
		const fakeFetch = async (url: string) => {
			if (url.includes("/git/matching-refs/")) {
				return new Response(
					JSON.stringify([
						{ ref: "refs/tags/template-nextjs-v0.9.0" },
						{ ref: "refs/tags/template-nextjs-v0.10.0" },
					]),
				);
			}
			if (url.includes("raw.githubusercontent.com")) {
				return new Response(JSON.stringify({ label: "Next.js" }));
			}
			if (url.includes("/releases/download/")) {
				archiveUrl = url;
				return new Response(new Uint8Array([1, 2, 3]));
			}
			throw new Error(`unexpected url: ${url}`);
		};

		const result = await downloadTemplateArchive(
			"nextjs",
			undefined,
			fakeFetch as typeof fetch,
		);
		expect(result.fromRefArchive).toBe(false);
		expect(result.bytes.length).toBe(3);
		expect(archiveUrl).toContain(
			"releases/download/template-nextjs-v0.10.0/template-nextjs.tar.gz",
		);
	});

	test("uses the codeload archive for an unreleased ref", async () => {
		let archiveUrl = "";
		const fakeFetch = async (url: string) => {
			archiveUrl = url;
			return new Response(new Uint8Array([4, 5]));
		};
		const result = await downloadTemplateArchive(
			"nextjs",
			"feature/branch",
			fakeFetch as typeof fetch,
		);
		expect(result.fromRefArchive).toBe(true);
		expect(archiveUrl).toContain("feature%2Fbranch");
	});

	test("errors for an unknown template", async () => {
		const fakeFetch = async (url: string) => {
			if (url.includes("/git/matching-refs/")) return new Response("[]");
			throw new Error("unexpected");
		};
		await expect(
			downloadTemplateArchive("missing", undefined, fakeFetch as typeof fetch),
		).rejects.toThrow('Unknown template "missing"');
	});
});

describe("extractTemplateArchive", () => {
	test("extracts a release asset with a top-level template folder", async () => {
		const workspace = mkdtempSync(join(tmpdir(), "template-asset-test-"));
		try {
			const templatesDir = join(workspace, "templates");
			const templateDir = join(templatesDir, "nextjs");
			mkdirSync(join(templateDir, "src"), { recursive: true });
			writeFileSync(join(templateDir, "template.json"), '{"name":"nextjs"}');
			writeFileSync(
				join(templateDir, ".releaserc.cjs"),
				"module.exports = {};",
			);
			writeFileSync(join(templateDir, "CHANGELOG.md"), "# changes");
			writeFileSync(join(templateDir, "src", "page.tsx"), "export default 1;");

			const archivePath = join(workspace, "template-nextjs.tar.gz");
			await tar.c({ gzip: true, file: archivePath, cwd: templatesDir }, [
				"nextjs",
			]);
			const targetDir = join(workspace, "app");
			mkdirSync(targetDir, { recursive: true });

			await extractTemplateArchive({
				bytes: readFileSync(archivePath),
				name: "nextjs",
				targetDir,
				fromRefArchive: false,
			});

			expect(existsSync(join(targetDir, "template.json"))).toBe(true);
			expect(existsSync(join(targetDir, "src", "page.tsx"))).toBe(true);
			expect(existsSync(join(targetDir, ".releaserc.cjs"))).toBe(false);
			expect(existsSync(join(targetDir, "CHANGELOG.md"))).toBe(false);
		} finally {
			rmSync(workspace, { recursive: true, force: true });
		}
	});

	test("extracts only templates/<name> from a codeload ref archive", async () => {
		const workspace = mkdtempSync(join(tmpdir(), "template-ref-test-"));
		try {
			const rootDir = join(workspace, "omnibase-main");
			const templateDir = join(rootDir, "templates", "nextjs");
			const otherDir = join(rootDir, "templates", "other");
			mkdirSync(join(templateDir, "src"), { recursive: true });
			mkdirSync(otherDir, { recursive: true });
			writeFileSync(join(templateDir, "template.json"), '{"name":"nextjs"}');
			writeFileSync(join(templateDir, "src", "page.tsx"), "export default 1;");
			writeFileSync(
				join(templateDir, ".releaserc.cjs"),
				"module.exports = {};",
			);
			writeFileSync(join(otherDir, "template.json"), '{"name":"other"}');
			writeFileSync(join(rootDir, "README.md"), "root");

			const archivePath = join(workspace, "ref.tar.gz");
			await tar.c({ gzip: true, file: archivePath, cwd: workspace }, [
				"omnibase-main",
			]);

			const targetDir = join(workspace, "app");
			mkdirSync(targetDir, { recursive: true });
			await extractTemplateArchive({
				bytes: readFileSync(archivePath),
				name: "nextjs",
				targetDir,
				fromRefArchive: true,
			});

			expect(existsSync(join(targetDir, "template.json"))).toBe(true);
			expect(existsSync(join(targetDir, "src", "page.tsx"))).toBe(true);
			expect(existsSync(join(targetDir, ".releaserc.cjs"))).toBe(false);
			expect(existsSync(join(targetDir, "other", "template.json"))).toBe(false);
			expect(existsSync(join(targetDir, "README.md"))).toBe(false);
		} finally {
			rmSync(workspace, { recursive: true, force: true });
		}
	});
});
