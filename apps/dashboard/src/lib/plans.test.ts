/// <reference types="bun" />

import { expect, test } from "bun:test";
import formatPrice from "./currency";
import {
	type BranchDisk,
	diskMaxError,
	extraDiskCents,
	isPaidSize,
	type Plan,
	planPriceLabel,
	sizeCents,
	sizeRate,
	sizeSummary,
} from "./plans";

const rate = (cents: number) => ({
	price_id: "price",
	hourly_cents: cents / 672,
	monthly_cents: cents,
});

const plan = (overrides: Partial<Plan>): Plan => ({
	id: "scale_tier",
	name: "Scale",
	display_name: "Scale",
	description: "",
	features_summary: "",
	postgres: [],
	availability: [],
	regions: [],
	rate: null,
	...overrides,
});

const size = (cents: number) => ({
	id: `size_${cents}`,
	name: "Size",
	description: "",
	included: false,
	rate: rate(cents),
});

const disk: BranchDisk = {
	size_gb: 30,
	max_gb: 100,
	used_bytes: null,
	included_gb: 10,
	largest_max_gb: 1000,
	extra_gb_month_cents: 12.5,
};

test("a tier shows its lowest price", () => {
	expect(planPriceLabel(plan({ postgres: [size(7900), size(3900)] }))).toBe(
		"From $39.00 / month",
	);
	expect(planPriceLabel(plan({ postgres: [size(500)] }))).toBe("$5.00 / month");
});

test("only Scale and Dedicated branches have a size to change", () => {
	expect(isPaidSize("postgres_dedicated_s")).toBe(true);
	expect(isPaidSize("postgres_lite")).toBe(false);
	expect(isPaidSize(null)).toBe(false);
	expect(isPaidSize(undefined)).toBe(false);
});

test("sizes without a price use the tier's price", () => {
	const lite = plan({ rate: rate(500) });
	const included = { ...size(0), rate: undefined };
	expect(sizeRate(lite, included)?.monthly_cents).toBe(500);
	expect(sizeRate(lite, size(3900))?.monthly_cents).toBe(3900);
});

test("a size lists what it includes", () => {
	const scale = {
		...size(3900),
		description: "Up to 1 CPU, 2 GB memory",
		resources: {
			cpu: 1,
			memory_mb: 2048,
			disk_gb: 10,
			app_cpu: 1,
			app_memory_mb: 512,
			max_connections: 100,
		},
	};
	expect(sizeSummary(scale)).toBe(
		"Up to 1 CPU, 2 GB memory, 10 GB disk included, 100 connections",
	);
	expect(sizeSummary({ ...scale, resources: null })).toBe(
		"Up to 1 CPU, 2 GB memory",
	);
});

test("only disk above the included amount costs extra", () => {
	expect(extraDiskCents(disk, 10)).toBe(0);
	expect(extraDiskCents(disk, 30)).toBe(250);
	expect(formatPrice(12.5, { maximumFractionDigits: 3 })).toBe("$0.125");
});

test("the disk maximum stays between the disk and the limit", () => {
	expect(diskMaxError(disk, "30")).toBeNull();
	expect(diskMaxError(disk, "1000")).toBeNull();
	expect(diskMaxError(disk, "29")).toContain("already 30 GB");
	expect(diskMaxError(disk, "1001")).toContain("1000 GB");
	expect(diskMaxError(disk, "30.5")).toContain("whole number");
	expect(diskMaxError(disk, "")).not.toBeNull();
});

test("a branch keeps its disk when it changes size", () => {
	const lite = { ...size(500), id: "postgres_lite" };
	const scale = { ...size(3900), id: "postgres_scale_s" };
	const tenGb = { ...disk, size_gb: 10 };
	expect(sizeCents(lite, tenGb)).toBe(500 + 9 * 12.5);
	expect(sizeCents(scale, { ...tenGb, included_gb: 1 })).toBe(3900);
	expect(sizeCents(lite, null)).toBe(500);
	expect(sizeCents(undefined, tenGb)).toBeNull();
});
