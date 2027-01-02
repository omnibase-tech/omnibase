import { type BillingItem, formatMicroUsd } from "./billing";

export type BillLine = {
	key: string;
	label: string;
	quantity: string;
	amount: number;
};

export type BillSection = {
	key: string;
	title: string;
	lines: BillLine[];
	amount: number;
};

const QUOTED = String.raw`("(?:[^"\\]|\\.)*")`;
const COMPUTE = new RegExp(
	`^(Main branch|Other branches) of ${QUOTED} \\((.+)\\): ([\\d.]+) hours$`,
);
const LEGACY_COMPUTE = new RegExp(
	`^(.+?) (project|branches on) ${QUOTED}: ([\\d.]+) hours$`,
);
const DISK = new RegExp(
	`^(?:Extra|Database) disk on ${QUOTED}, branch ${QUOTED}: ([\\d.]+) GB-months`,
);
const OTHER_COMPUTE = /^Other projects and branches: ([\d.]+) hours$/;
const OTHER_DISK =
	/^(?:Extra|Database) disk on other branches: ([\d.]+) GB-months/;
const OVERAGE = /^(.+) above the included amount$/;

const OTHER_PROJECTS = { key: "other", title: "Other projects" };
const OVERAGES = { key: "overages", title: "Usage above the included amounts" };
const OTHER_CHARGES = { key: "charges", title: "Other charges" };

type ParsedItem = {
	section: { key: string; title: string };
	label: string;
	quantity: string;
};

function unquote(value: string): string {
	try {
		return JSON.parse(value);
	} catch {
		return value.slice(1, -1);
	}
}

function measure(value: string, unit: string): string {
	const amount = Number(value);
	if (amount === 0) return `<0.01 ${unit}`;
	return `${amount.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})} ${unit}`;
}

function projectSection(quotedName: string) {
	const title = unquote(quotedName);
	return { key: `project:${title}`, title };
}

function parseItem({ description, quantity }: BillingItem): ParsedItem {
	const compute = COMPUTE.exec(description);
	if (compute) {
		const [, branches, project, size, hours] = compute;
		return {
			section: projectSection(project),
			label: `${branches} · ${size}`,
			quantity: measure(hours, "hours"),
		};
	}
	const legacyCompute = LEGACY_COMPUTE.exec(description);
	if (legacyCompute) {
		const [, size, kind, project, hours] = legacyCompute;
		return {
			section: projectSection(project),
			label: `${kind === "project" ? "Main branch" : "Other branches"} · ${size}`,
			quantity: measure(hours, "hours"),
		};
	}
	const disk = DISK.exec(description);
	if (disk) {
		const [, project, branch, gbMonths] = disk;
		return {
			section: projectSection(project),
			label: `Extra disk · ${unquote(branch)}`,
			quantity: measure(gbMonths, "GB-months"),
		};
	}
	const otherCompute = OTHER_COMPUTE.exec(description);
	if (otherCompute) {
		return {
			section: OTHER_PROJECTS,
			label: "Branches",
			quantity: measure(otherCompute[1], "hours"),
		};
	}
	const otherDisk = OTHER_DISK.exec(description);
	if (otherDisk) {
		return {
			section: OTHER_PROJECTS,
			label: "Extra disk",
			quantity: measure(otherDisk[1], "GB-months"),
		};
	}
	const overage = OVERAGE.exec(description);
	if (overage) {
		return {
			section: OVERAGES,
			label: overage[1],
			quantity: quantity.toLocaleString("en-US"),
		};
	}
	return { section: OTHER_CHARGES, label: description, quantity: "" };
}

export function billSections(items: BillingItem[]): BillSection[] {
	const sections = new Map<string, BillSection>();
	for (const item of items) {
		const { section, label, quantity } = parseItem(item);
		const current = sections.get(section.key) ?? {
			...section,
			lines: [],
			amount: 0,
		};
		current.lines.push({
			key: item.key,
			label,
			quantity,
			amount: item.amount_micro_usd,
		});
		current.amount += item.amount_micro_usd;
		sections.set(section.key, current);
	}
	const last = [OTHER_PROJECTS.key, OVERAGES.key, OTHER_CHARGES.key];
	return [...sections.values()].sort(
		(a, b) => last.indexOf(a.key) - last.indexOf(b.key),
	);
}

export function formatBillAmount(amount: number): string {
	return amount > 0 && amount < 5_000 ? "<$0.01" : formatMicroUsd(amount);
}
