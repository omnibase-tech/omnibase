import { formatBytes } from "@/lib/metrics";
import type { BranchDisk } from "@/lib/plans";

export type TableSize = {
	schema: string;
	name: string;
	total_bytes: number;
	data_bytes: number;
	index_bytes: number;
	large_value_bytes: number;
	rows: number;
	dead_rows: number;
	last_vacuum_at: string | null;
};

export type DatabaseTables = {
	database_bytes: number;
	table_count: number;
	tables: TableSize[];
};

export type TableSort = "total_bytes" | "index_bytes" | "rows" | "dead_rows";

export function sortTables(tables: TableSize[], key: TableSort): TableSize[] {
	return [...tables].sort((a, b) => b[key] - a[key]);
}

export function percentOf(bytes: number, total: number): number {
	return total > 0 ? (bytes / total) * 100 : 0;
}

export function sizeSummary(
	data: DatabaseTables,
	disk: Pick<BranchDisk, "size_gb" | "used_bytes"> | null,
): string {
	const parts = [`The database is ${formatBytes(data.database_bytes)}.`];
	if (disk && disk.used_bytes !== null) {
		parts.push(
			`${formatBytes(disk.used_bytes)} of the ${disk.size_gb} GB disk is used, including write logs and other files.`,
		);
	} else if (disk) {
		parts.push(`The disk is ${disk.size_gb} GB.`);
	}
	if (data.table_count > data.tables.length) {
		parts.push(
			`Showing the largest ${data.tables.length} of ${data.table_count} tables.`,
		);
	}
	return parts.join(" ");
}
