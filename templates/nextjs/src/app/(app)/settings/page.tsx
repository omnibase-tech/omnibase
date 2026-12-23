import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveWorkspace } from "@/lib/workspace";

export default async function SettingsPage() {
	const workspace = await getActiveWorkspace();

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
				<p className="text-sm text-muted-foreground">
					Workspace and account settings.
				</p>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Account</CardTitle>
					<CardDescription>
						Update your profile, password, and authentication methods.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Button asChild variant="outline">
						<Link href="/auth/settings">Manage account</Link>
					</Button>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Workspace</CardTitle>
					<CardDescription>
						Your active workspace is selected in the header switcher.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-1 text-sm">
					<p>
						<span className="text-muted-foreground">Name: </span>
						{workspace?.name ?? "—"}
					</p>
					<p>
						<span className="text-muted-foreground">ID: </span>
						<code className="text-xs">{workspace?.id ?? "—"}</code>
					</p>
				</CardContent>
			</Card>
		</div>
	);
}
