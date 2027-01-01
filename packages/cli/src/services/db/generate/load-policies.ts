import { existsSync, readdirSync } from "node:fs";
import Module from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { clearRegistry } from "./policies";

type ResolveFilename = (request: string, ...rest: unknown[]) => string;

const CLI_MODULES: Record<string, string> = {
	"@omnibase/cli/db/policies": "./policies",
	"@omnibase/cli/db/rls-policies": "./rls-policies",
};

export function resolveCliModule(request: string): string | null {
	const local = CLI_MODULES[request];
	return local ? require.resolve(local) : null;
}

async function withCliModules<T>(run: () => Promise<T>): Promise<T> {
	const loader = Module as unknown as { _resolveFilename: ResolveFilename };
	const original = loader._resolveFilename;
	loader._resolveFilename = function (this: unknown, request, ...rest) {
		return resolveCliModule(request) ?? original.call(this, request, ...rest);
	};
	try {
		return await run();
	} finally {
		loader._resolveFilename = original;
	}
}

async function loadFile(policiesDir: string, file: string): Promise<void> {
	try {
		await import(pathToFileURL(join(policiesDir, file)).href);
	} catch (e) {
		throw new Error(
			`Failed to load policy file ${file}: ${e instanceof Error ? e.message : String(e)}`,
		);
	}
}

export async function loadPolicies(dir: string): Promise<void> {
	clearRegistry();

	const policiesDir = resolve(dir);
	if (!existsSync(join(policiesDir, "index.ts"))) return;

	require("tsx");

	await withCliModules(async () => {
		await loadFile(policiesDir, "index.ts");
		const files = readdirSync(policiesDir).filter(
			(f) => f.endsWith(".ts") && f !== "index.ts",
		);
		for (const file of files) await loadFile(policiesDir, file);
	});
}
