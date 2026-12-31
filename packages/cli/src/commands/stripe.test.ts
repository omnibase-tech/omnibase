import { expect, test } from "bun:test";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { saveWebhookSecret } from "./stripe";

test("saveWebhookSecret only saves when there is one webhook", () => {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "omnibase-stripe-"));
	try {
		fs.mkdirSync(path.join(root, "omnibase"));
		const file = path.join(root, "omnibase", ".env.main");
		fs.writeFileSync(file, "OTHER=1\nSTRIPE_WEBHOOK_SECRET=old\n");

		expect(
			saveWebhookSecret(root, "main", [{ secret: "a" }, { secret: "b" }]),
		).toBe(false);
		expect(saveWebhookSecret(root, "main", [{ secret: "whsec_new" }])).toBe(
			true,
		);
		expect(fs.readFileSync(file, "utf-8")).toBe(
			"OTHER=1\nSTRIPE_WEBHOOK_SECRET=whsec_new\n",
		);
	} finally {
		fs.rmSync(root, { recursive: true, force: true });
	}
});
