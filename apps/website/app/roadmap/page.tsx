import { ArrowRight, Github } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface GithubMilestone {
	html_url: string;
	id: number;
	title: string;
	description: string | null;
	open_issues: number;
	closed_issues: number;
	closed_at: string | null;
}

type RoadmapColumn = "now" | "next" | "shipped";

function RoadmapCard({ milestone }: { milestone: GithubMilestone }) {
	const total: number = milestone.open_issues + milestone.closed_issues;
	const closedPercent: number =
		total > 0 ? (milestone.closed_issues / total) * 100 : 0;
	const openPercent: number = total > 0 ? 100 - closedPercent : 0;

	return (
		<Link href={milestone.html_url} target="_blank" rel="noopener noreferrer">
			<Card className="shadow-none gap-2">
				<CardHeader>
					<CardTitle>{milestone.title}</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					{milestone.description && (
						<div className="text-xs text-muted-foreground">
							{truncate(milestone.description, 200)}
						</div>
					)}

					<div
						role="progressbar"
						aria-valuemin={0}
						aria-valuemax={total}
						aria-valuenow={milestone.closed_issues}
						aria-label={`${milestone.closed_issues} / ${total} issues closed`}
						className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
					>
						<div
							className="h-full bg-primary transition-all"
							style={{ width: `${closedPercent}%` }}
						/>
						<div
							className="h-full bg-muted-foreground/30"
							style={{ width: `${openPercent}%` }}
						/>
					</div>

					<div className="flex items-center justify-between text-xs text-muted-foreground">
						<span>
							{milestone.closed_issues} / {total} done
						</span>
						<span>
							{milestone.open_issues} open · {Math.round(closedPercent)}%
						</span>
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}

function EmptyColumnCard() {
	return (
		<Card className="border-dashed shadow-none">
			<CardContent className="text-xs text-muted-foreground">
				Nothing here yet
			</CardContent>
		</Card>
	);
}

async function fetchMilestones(): Promise<GithubMilestone[]> {
	const headers: Record<string, string> = {
		Accept: "application/vnd.github+json",
		"User-Agent": "omnibase-website",
		"X-GitHub-Api-Version": "2022-11-28",
	};

	// Optional but recommended: raises the limit from 60/h to 5000/h
	if (process.env.GITHUB_TOKEN) {
		headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	}

	const response = await fetch(
		"https://api.github.com/repos/omnibase-tech/omnibase/milestones?state=all&per_page=100",
		{
			headers,
			// Cache for 5 min so you're not hitting GitHub on every request
			next: { revalidate: 300 },
		},
	);

	if (!response.ok) {
		throw new Error(
			`GitHub API error: ${response.status} ${response.statusText}`,
		);
	}

	const data: GithubMilestone[] = await response.json();
	return data;
}

function truncate(text: string, maxLength: number): string {
	if (text.length <= maxLength) return text;
	return `${text.slice(0, maxLength).trimEnd()}…`;
}

export default async function Roadmap() {
	let milestones: GithubMilestone[] = [];
	try {
		milestones = await fetchMilestones();
	} catch (error) {
		console.error(error);
	}

	const columns: Record<RoadmapColumn, GithubMilestone[]> = {
		now: [],
		next: [],
		shipped: [],
	};

	columns.now = milestones.filter(
		(milestone) => milestone.closed_issues > 0 && milestone.open_issues > 0,
	);
	columns.next = milestones.filter((milestone) => milestone.closed_issues <= 0);
	columns.shipped = milestones.filter(
		(milestone) => milestone.closed_at && milestone.open_issues === 0,
	);

	return (
		<main className="py-16 md:py-24">
			<div className="container mx-auto max-w-6xl px-4">
				{/* Header */}
				<div className="text-center mb-12">
					<h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
						What we are building next
					</h1>
					<p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
						Pulled live from our GitHub milestones. Every card updates the
						moment work moves on GitHub.
					</p>
					<div className="flex items-center justify-center mt-4">
						<Link
							href="https://github.com/omnibase-tech/omnibase/milestones"
							target="_blank"
							rel="noopener noreferrer"
							className="w-full md:w-auto"
						>
							<Button variant="outline">
								<Github />
								View on Github
							</Button>
						</Link>
					</div>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
					<div>
						<div className="flex items-center gap-2">
							<div className="h-3 w-3 rounded-full bg-primary"></div>
							<span className="font-bold">Now </span>
							<span className="text-sm text-muted-foreground">
								{columns.now.length}
							</span>
						</div>
						<div className="text-muted-foreground text-xs">
							Being worked on right now.
						</div>
						<div className="mt-4">
							{columns.now.length > 0 ? (
								<div className="flex flex-col gap-2">
									{columns.now.map((milestone) => (
										<RoadmapCard key={milestone.id} milestone={milestone} />
									))}
								</div>
							) : (
								<EmptyColumnCard />
							)}
						</div>
					</div>
					<div>
						<div className="flex items-center gap-2">
							<div className="h-3 w-3 rounded-full bg-muted-foreground"></div>
							<span className="font-bold">Next </span>
							<span className="text-sm text-muted-foreground">
								{columns.next.length}
							</span>
						</div>
						<div className="text-muted-foreground text-xs">
							Planned and up soon.
						</div>
						<div className="mt-4">
							{columns.next.length > 0 ? (
								<div className="flex flex-col gap-2">
									{columns.next.map((milestone) => (
										<RoadmapCard key={milestone.id} milestone={milestone} />
									))}
								</div>
							) : (
								<EmptyColumnCard />
							)}
						</div>
					</div>
					<div>
						<div className="flex items-center gap-2">
							<div className="h-3 w-3 rounded-full bg-green-500"></div>
							<span className="font-bold">Shipped</span>
							<span className="text-sm text-muted-foreground">
								{columns.shipped.length}
							</span>
						</div>
						<div className="text-muted-foreground text-xs">
							Recently released.
						</div>
						<div className="mt-4">
							{columns.shipped.length > 0 ? (
								<div className="flex flex-col gap-2">
									{columns.shipped.map((milestone) => (
										<RoadmapCard key={milestone.id} milestone={milestone} />
									))}
								</div>
							) : (
								<EmptyColumnCard />
							)}
						</div>
					</div>
				</div>

				<Card className="mt-8 gap-0 shadow-none">
					<CardHeader>
						<CardTitle>Have an idea?</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="grid md:grid-cols-2 gap-2">
							<span className="text-sm text-muted-foreground">
								Ideas we haven't committed to yet live in GitHub Discussions.
								Upvote the ones you want, or suggest your own.
							</span>
							<div className="flex justify-end">
								<Link
									href="https://github.com/omnibase-tech/omnibase/discussions/categories/ideas"
									target="_blank"
									rel="noopener noreferrer"
									className="w-full md:w-auto"
								>
									<Button className="w-full max-w-none">
										Browse ideas <ArrowRight />
									</Button>
								</Link>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</main>
	);
}
