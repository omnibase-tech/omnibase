import { describe, expect, test } from "bun:test";
import {
	type OrganizationEmailDomain,
	sendingAddress,
	sharedAddress,
} from "./email-domains";

function domain(
	name: string,
	settings: Partial<OrganizationEmailDomain> = {},
): OrganizationEmailDomain {
	return {
		domain_id: name,
		domain: name,
		status: "verified",
		records: [],
		mailbox: "noreply",
		is_default: false,
		projects: [],
		...settings,
	};
}

const shop = { id: "p-1", name: "Shop" };

describe("sendingAddress", () => {
	test("uses the project's domain, then the default, then the shared address", () => {
		const own = domain("shop.com", { mailbox: "hello", projects: [shop] });
		const org = domain("acme.com", { is_default: true });
		expect(sendingAddress([org, own], "p-1")).toBe("hello@shop.com");
		expect(sendingAddress([org, own], "p-2")).toBe("noreply@acme.com");
		expect(sendingAddress([org, own])).toBe("noreply@acme.com");
		expect(sendingAddress([own], "p-2")).toBe(sharedAddress);
		expect(sendingAddress([])).toBe(sharedAddress);
	});

	test("skips domains that aren't verified", () => {
		const own = domain("shop.com", { status: "pending", projects: [shop] });
		const org = domain("acme.com", { is_default: true });
		expect(sendingAddress([org, own], "p-1")).toBe("noreply@acme.com");
		expect(sendingAddress([{ ...org, status: "failed" }, own], "p-1")).toBe(
			sharedAddress,
		);
	});
});
