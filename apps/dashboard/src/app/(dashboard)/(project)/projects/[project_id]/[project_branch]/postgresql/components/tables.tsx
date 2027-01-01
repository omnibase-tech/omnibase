"use client";

import { Loader2 } from "lucide-react";
import * as React from "react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { managedHostingRequest } from "@/lib/billing";
import { EMPTY, formatBytes } from "@/lib/metrics";
import type { BranchDisk } from "@/lib/plans";
import {
	type DatabaseTables,
	percentOf,
	sizeSummary,
	sortTables,
	type TableSort,
} from "@/lib/table-sizes";

const COLUMNS = 8;

function formatDate(timestamp: string | null): string {
	return timestamp
		? new Date(timestamp).toLocaleDateString("en-US", {
				month: "short",
				day: "numeric",
				year: "numeric",
			})
		: EMPTY;
}

export default function Tables({
	projectBranchId,
}: {
	projectBranchId: string;
}) {
	const card = React.useRef<HTMLDivElement>(null);
	const [data, setData] = React.useState<DatabaseTables | null>(null);
	const [disk, setDisk] = React.useState<BranchDisk | null>(null);
	const [error, setError] = React.useState<string | null>(null);
	const [sort, setSort] = React.useState<TableSort>("total_bytes");

	React.useEffect(() => {
		let cancelled = false;
		setData(null);
		setDisk(null);
		setError(null);

		managedHostingRequest<{ data: DatabaseTables }>(
			`/project_branches/${projectBranchId}/postgresql/tables`,
		)
			.then((response) => {
				if (!cancelled) setData(response.data);
			})
			.catch(() => {
				if (!cancelled) {
					setError("Couldn't load the tables. Reload the page to try again.");
				}
			});
		managedHostingRequest<BranchDisk>(
			`/project_branches/${projectBranchId}/disk`,
		)
			.then((response) => {
				if (!cancelled) setDisk(response);
			})
			.catch(() => {});

		return () => {
			cancelled = true;
		};
	}, [projectBranchId]);

	const loaded = data !== null || error !== null;
	React.useEffect(() => {
		if (loaded && window.location.hash === "#tables") {
			card.current?.scrollIntoView();
		}
	}, [loaded]);

	const tables = React.useMemo(
		() => sortTables(data?.tables ?? [], sort),
		[data, sort],
	);
	const message =
		error ?? (data && tables.length === 0 ? "No tables found" : null);

	return (
		<Card id="tables" ref={card} className="scroll-mt-20 gap-0 py-0">
			<CardHeader className="flex items-center gap-4 pt-5 pb-4">
				<div className="grid flex-1">
					<CardTitle>Tables</CardTitle>
					<CardDescription>
						{data
							? sizeSummary(data, disk)
							: "What is using your database disk"}
					</CardDescription>
				</div>
				<Select value={sort} onValueChange={(v) => setSort(v as TableSort)}>
					<SelectTrigger className="ml-auto w-36" aria-label="Sort tables by">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="total_bytes">Total size</SelectItem>
						<SelectItem value="index_bytes">Index size</SelectItem>
						<SelectItem value="rows">Rows</SelectItem>
						<SelectItem value="dead_rows">Dead rows</SelectItem>
					</SelectContent>
				</Select>
			</CardHeader>
			<Separator />
			<CardContent className="p-0 [&>div]:max-h-92 [&>div]:overflow-auto">
				<Table>
					<TableHeader className="sticky top-0 z-10 bg-card shadow-[0_1px_0_var(--border)]">
						<TableRow>
							<TableHead className="px-4">Table</TableHead>
							<TableHead>Total size</TableHead>
							<TableHead>Data</TableHead>
							<TableHead>Indexes</TableHead>
							<TableHead>Large values</TableHead>
							<TableHead>Rows (about)</TableHead>
							<TableHead>Dead rows</TableHead>
							<TableHead>Last vacuum</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{!loaded || message ? (
							<TableRow>
								<TableCell
									colSpan={COLUMNS}
									className="px-4 py-6 text-center text-muted-foreground"
								>
									{message ?? (
										<div className="flex items-center justify-center gap-2">
											<Loader2 className="h-5 w-5 animate-spin" />
											<p>Loading tables...</p>
										</div>
									)}
								</TableCell>
							</TableRow>
						) : (
							tables.map((table) => {
								const share = percentOf(
									table.total_bytes,
									data?.database_bytes ?? 0,
								);
								return (
									<TableRow
										key={`${table.schema}.${table.name}`}
										className="tabular-nums [&>td]:text-muted-foreground"
									>
										<TableCell className="px-4 py-2 font-mono text-xs">
											{table.schema}.
											<span className="text-foreground">{table.name}</span>
										</TableCell>
										<TableCell>
											<span className="text-foreground">
												{formatBytes(table.total_bytes)}
											</span>{" "}
											({share < 1 ? "<1" : Math.round(share)}%)
										</TableCell>
										<TableCell>{formatBytes(table.data_bytes)}</TableCell>
										<TableCell>{formatBytes(table.index_bytes)}</TableCell>
										<TableCell>
											{formatBytes(table.large_value_bytes)}
										</TableCell>
										<TableCell>{table.rows.toLocaleString("en-US")}</TableCell>
										<TableCell>
											{table.dead_rows.toLocaleString("en-US")}
										</TableCell>
										<TableCell>{formatDate(table.last_vacuum_at)}</TableCell>
									</TableRow>
								);
							})
						)}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
