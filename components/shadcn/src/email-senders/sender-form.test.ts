import { expect, test } from "bun:test";
import type { EmailDomain, EmailSender } from "@omnibase/sdk";
import {
	isSenderName,
	PROJECT_ADDRESS,
	senderForm,
	senderSettings,
} from "./sender-form";

const domains = [
	{ id: "d1", domain: "mail.example.com" },
] as unknown as EmailDomain[];

const sender = {
	name: "billing",
	fromName: "Acme",
	fromEmail: "invoices@mail.example.com",
	domainId: "d1",
	isDefault: true,
} as unknown as EmailSender;

test("editing without changes keeps every setting", () => {
	expect(senderSettings(senderForm(sender), domains)).toEqual({
		fromName: "Acme",
		fromEmail: "invoices@mail.example.com",
		domainId: "d1",
		isDefault: true,
	});
});

test("the project address sends no domain or address", () => {
	const form = { ...senderForm(sender), domainId: PROJECT_ADDRESS };
	expect(senderSettings(form, domains)).toEqual({
		fromName: "Acme",
		isDefault: true,
	});
});

test("an empty mailbox leaves the address to the API", () => {
	const form = { ...senderForm(sender), mailbox: " " };
	expect(senderSettings(form, domains)).not.toHaveProperty("fromEmail");
});

test("sender names follow the API's rules", () => {
	for (const name of ["billing", "a", "product-updates", "a".repeat(50)]) {
		expect(isSenderName(name)).toBe(true);
	}
	for (const name of ["", "Billing", "-a", "a-", "a b", "a".repeat(51)]) {
		expect(isSenderName(name)).toBe(false);
	}
});
