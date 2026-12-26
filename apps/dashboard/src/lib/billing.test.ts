/// <reference types="bun" />

import { afterEach, expect, test } from "bun:test";
import {
	type BillingOverview,
	canMoveToFree,
	formatHourlyRate,
	formatMicroUsd,
	ManagedHostingError,
	managedHostingRequest,
	paymentFailedMessage,
	usageRows,
} from "./billing";

const originalFetch = globalThis.fetch;

afterEach(() => {
	globalThis.fetch = originalFetch;
});

function respondWith(status: number, body: unknown) {
	process.env.NEXT_PUBLIC_MANAGED_HOSTING_API_URL = "https://hosting.test";
	globalThis.fetch = (async () =>
		new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

async function requestError(): Promise<ManagedHostingError> {
	try {
		await managedHostingRequest("/projects");
	} catch (error) {
		if (error instanceof ManagedHostingError) return error;
	}
	throw new Error("expected the request to fail");
}

test("a plan limit is recognised by its code", async () => {
	respondWith(402, { error: "Upgrade", code: "branch_limit_reached" });
	const error = await requestError();
	expect(error.message).toBe("Upgrade");
	expect(error.isPlanLimit).toBe(true);
});

test("other failures are not plan limits", async () => {
	respondWith(500, { error: "Broken" });
	const error = await requestError();
	expect(error.isPlanLimit).toBe(false);
});

test("prices keep enough precision for hourly rates", () => {
	expect(formatHourlyRate(2.232)).toBe("$0.0223");
	expect(formatHourlyRate(0.744)).toBe("$0.0074");
	expect(formatMicroUsd(15_000_000)).toBe("$15.00");
});

test("included amounts scale with the months in the period", () => {
	const rows = usageRows(
		{
			worker_requests: 10,
			worker_cpu_ms: 0,
			r2_storage_gb_month: 0,
			r2_writes: 0,
			r2_reads: 0,
			emails: 3,
			allowance_months: 2,
		},
		{
			worker_requests: 250_000,
			worker_cpu_ms: 1,
			r2_storage_gb: 5,
			r2_writes: 1,
			r2_reads: 1,
			emails: 1_000,
		},
	);
	expect(rows[0]).toEqual({
		label: "Worker requests",
		used: 10,
		included: 500_000,
	});
	expect(rows.at(-1)?.included).toBe(2_000);
});

const payg = { id: "payg" } as BillingOverview["plan"];
const free = { id: "free" } as BillingOverview["plan"];

test("a failed payment explains what happens once the subscription ended", () => {
	const ended = paymentFailedMessage(
		{ plan: payg, subscribed: false },
		"March 1, 2026",
	);
	expect(ended).toContain("March 1, 2026");
	expect(ended).toContain("moves you to the Free plan");
	for (const overview of [
		{ plan: payg, subscribed: true },
		{ plan: free, subscribed: false },
	]) {
		expect(paymentFailedMessage(overview, "March 1, 2026")).not.toContain(
			"subscription has ended",
		);
	}
});

test("moving to Free is offered while active or after the subscription ended", () => {
	const cases: [Parameters<typeof canMoveToFree>[0], boolean][] = [
		[{ plan: payg, status: "active", subscribed: true }, true],
		[{ plan: payg, status: "grace", subscribed: false }, true],
		[{ plan: payg, status: "grace", subscribed: true }, false],
		[{ plan: payg, status: "canceling", subscribed: true }, false],
		[{ plan: free, status: "active", subscribed: false }, false],
	];
	for (const [overview, want] of cases) {
		expect(canMoveToFree(overview)).toBe(want);
	}
});
