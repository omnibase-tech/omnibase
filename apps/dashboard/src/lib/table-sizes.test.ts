import { expect, test } from "bun:test";
import {
	percentOf,
	sizeSummary,
	sortTables,
	type TableSize,
} from "./table-sizes";

const table = (name: string, values: Partial<TableSize>): TableSize => ({
	schema: "public",
	name,
	total_bytes: 0,
	data_bytes: 0,
	index_bytes: 0,
	large_value_bytes: 0,
	rows: 0,
	dead_rows: 0,
	last_vacuum_at: null,
	...values,
});
const GB = 1024 ** 3;

test("tables sort by the chosen column, largest first", () => {
	const tables = [
		table("a", { total_bytes: 9, dead_rows: 1 }),
		table("b", { total_bytes: 3, dead_rows: 7 }),
	];
	expect(sortTables(tables, "total_bytes").map((t) => t.name)).toEqual([
		"a",
		"b",
	]);
	expect(sortTables(tables, "dead_rows").map((t) => t.name)).toEqual([
		"b",
		"a",
	]);
});

test("the share of an empty database is zero", () => {
	expect(percentOf(5, 0)).toBe(0);
	expect(percentOf(5, 20)).toBe(25);
});

test("the summary only says what is known", () => {
	const data = { database_bytes: GB, table_count: 1, tables: [table("a", {})] };
	expect(sizeSummary(data, null)).toBe("The database is 1.0 GB.");
	expect(sizeSummary(data, { size_gb: 2, used_bytes: null })).toBe(
		"The database is 1.0 GB. The disk is 2 GB.",
	);
	expect(
		sizeSummary(
			{ ...data, table_count: 300 },
			{ size_gb: 2, used_bytes: 1.5 * GB },
		),
	).toBe(
		"The database is 1.0 GB. 1.5 GB of the 2 GB disk is used, including write logs and other files. Showing the largest 1 of 300 tables.",
	);
});
