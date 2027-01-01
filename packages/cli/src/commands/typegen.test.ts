import { expect, spyOn, test } from "bun:test";
import { Command } from "commander";
import { DatabaseMigrationService } from "../services/db/migrate";
import * as environment from "../utils/environment";
import { addTypegenCommands } from "./typegen";

async function schemasFor(...args: string[]): Promise<string> {
	const env = spyOn(environment, "selectEnvironment").mockResolvedValue(
		{} as Awaited<ReturnType<typeof environment.selectEnvironment>>,
	);
	const typegen = spyOn(
		DatabaseMigrationService.prototype,
		"typegen",
	).mockResolvedValue(undefined);
	try {
		const program = new Command();
		addTypegenCommands(program);
		await program.parseAsync(["typegen", "-l", "typescript", ...args], {
			from: "user",
		});
		return typegen.mock.calls[0][2] as string;
	} finally {
		typegen.mockRestore();
		env.mockRestore();
	}
}

test("typegen includes storage unless other schemas are asked for", async () => {
	expect(await schemasFor()).toBe("public,storage");
	expect(await schemasFor("--schema", "public,analytics")).toBe(
		"public,analytics",
	);
});
