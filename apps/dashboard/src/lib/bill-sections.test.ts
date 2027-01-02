/// <reference types="bun" />

import { expect, test } from "bun:test";
import { billSections, formatBillAmount } from "./bill-sections";
import type { BillingItem } from "./billing";

function item(
	description: string,
	amount_micro_usd = 10_000,
	quantity = 1,
): BillingItem {
	return { key: description, description, quantity, amount_micro_usd };
}

test("charges are grouped under their project with a subtotal", () => {
	const sections = billSections([
		item('Lite project "my-app": 33.98 hours', 250_000),
		item('Scale S branches on "my-app": 8.18 hours', 60_000),
		item('Lite project "other": 1234.50 hours', 90_000),
		item(
			'Database disk on "my-app", branch "main": 0.66 GB-months above the included disk',
			80_000,
		),
	]);
	expect(sections.map((s) => [s.title, s.amount])).toEqual([
		["my-app", 390_000],
		["other", 90_000],
	]);
	expect(sections[0].lines.map((l) => [l.label, l.quantity])).toEqual([
		["Main branch · Lite", "33.98 hours"],
		["Other branches · Scale S", "8.18 hours"],
		["Extra disk · main", "0.66 GB-months"],
	]);
	expect(sections[1].lines[0].quantity).toBe("1,234.50 hours");
});

test("the old and new API wording give the same bill", () => {
	const lines = (descriptions: string[]) =>
		billSections(descriptions.map((d) => item(d))).map((s) => [
			s.title,
			s.lines.map((l) => [l.label, l.quantity]),
		]);
	expect(
		lines([
			'Main branch of "my-app" (Scale S): 2.18 hours',
			'Other branches of "my-app" (Lite): 8.18 hours',
			'Extra disk on "my-app", branch "main": 0.66 GB-months',
			"Extra disk on other branches: 2.00 GB-months",
		]),
	).toEqual(
		lines([
			'Scale S project "my-app": 2.18 hours',
			'Lite branches on "my-app": 8.18 hours',
			'Database disk on "my-app", branch "main": 0.66 GB-months above the included disk',
			"Database disk on other branches: 2.00 GB-months above the included disk",
		]),
	);
});

test("names with quotes and separators stay whole", () => {
	const [section] = billSections([
		item(String.raw`Lite project "a \"b\": c": 1.00 hours`),
	]);
	expect(section.title).toBe('a "b": c');
});

test("charges outside a project come after the projects", () => {
	const sections = billSections([
		item("Something new"),
		item("Emails above the included amount", 10_000, 1_500),
		item("Other projects and branches: 5.00 hours"),
		item(
			"Database disk on other branches: 2.00 GB-months above the included disk",
		),
		item('Lite project "other": 1.00 hours'),
	]);
	expect(sections.map((s) => s.title)).toEqual([
		"other",
		"Other projects",
		"Usage above the included amounts",
		"Other charges",
	]);
	expect(sections[1].lines).toHaveLength(2);
	expect(sections[2].lines[0]).toMatchObject({
		label: "Emails",
		quantity: "1,500",
	});
	expect(sections[3].lines[0].label).toBe("Something new");
});

test("small charges are not shown as zero", () => {
	const [section] = billSections([
		item(
			'Database disk on "a", branch "b": 0.00 GB-months above the included disk',
			400,
		),
	]);
	expect(section.lines[0].quantity).toBe("<0.01 GB-months");
	expect(formatBillAmount(400)).toBe("<$0.01");
	expect(formatBillAmount(5_000)).toBe("$0.01");
	expect(formatBillAmount(0)).toBe("$0.00");
});
