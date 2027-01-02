import { expect, test } from "bun:test";
import { PostgrestClient } from "@supabase/postgrest-js";
import {
	findFreeOrganization,
	isInviteToFreeOrganization,
} from "./free-organization";

type Tables = {
	tenant_users?: unknown[];
	tenant_invites?: unknown[];
	tenant_billing?: unknown[];
};

function database(tables: Tables, status = 200) {
	const requests: URL[] = [];
	const db = new PostgrestClient("https://api.test/rest", {
		fetch: (async (input: string | URL) => {
			const url = new URL(String(input));
			requests.push(url);
			const table = url.pathname.split("/").at(-1) as keyof Tables;
			return new Response(
				JSON.stringify(
					status === 200 ? (tables[table] ?? []) : { message: "down" },
				),
				{ status },
			);
		}) as unknown as typeof fetch,
	});
	return { db, requests };
}

const member = (id: string, name: string) => ({
	tenant_id: id,
	tenants: { name },
});

test("an organization with no billing row is on Free", async () => {
	const { db } = database({ tenant_users: [member("a", "Acme")] });
	expect(await findFreeOrganization(db, "user")).toEqual({
		id: "a",
		name: "Acme",
	});
});

test("pay as you go organizations don't count", async () => {
	const { db, requests } = database({
		tenant_users: [member("a", "Acme"), member("b", "Beta")],
		tenant_billing: [{ tenant_id: "a" }],
	});
	expect((await findFreeOrganization(db, "user"))?.name).toBe("Beta");
	expect(requests[0].searchParams.get("user_id")).toBe("eq.user");
	expect(requests[1].searchParams.get("tenant_id")).toBe("in.(a,b)");
	expect(requests[1].searchParams.get("plan_id")).toBe("neq.free");

	const paid = database({
		tenant_users: [member("a", "Acme")],
		tenant_billing: [{ tenant_id: "a" }],
	});
	expect(await findFreeOrganization(paid.db, "user")).toBeUndefined();
});

test("someone in no organization can create one", async () => {
	const { db, requests } = database({});
	expect(await findFreeOrganization(db, "user")).toBeUndefined();
	expect(requests).toHaveLength(1);
});

test("an invite is checked against the plan of its organization", async () => {
	const invite = [member("a", "Acme")];
	const free = database({ tenant_invites: invite });
	expect(await isInviteToFreeOrganization(free.db, "tok")).toBe(true);

	const paid = database({
		tenant_invites: invite,
		tenant_billing: [{ tenant_id: "a" }],
	});
	expect(await isInviteToFreeOrganization(paid.db, "tok")).toBe(false);

	const unknown = database({});
	expect(await isInviteToFreeOrganization(unknown.db, "tok")).toBe(false);
});

test("a failed lookup never counts as having no organization", async () => {
	const { db } = database({}, 500);
	await expect(findFreeOrganization(db, "user")).rejects.toThrow("down");
	await expect(isInviteToFreeOrganization(db, "tok")).rejects.toThrow("down");
});
