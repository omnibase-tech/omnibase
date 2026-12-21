import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiBaseUrl } from "@/lib/server";
import { getActiveWorkspace } from "@/lib/workspace";

export default async function SettingsPage() {
	const workspace = await getActiveWorkspace();

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
				<p className="text-sm text-muted-foreground">
					Workspace, account, and API access settings.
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
					<CardTitle>API keys</CardTitle>
					<CardDescription>
						Server-side callers use the Omnibase service key. Keep it on the
						server only.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4 text-sm">
					<div className="space-y-1">
						<p className="font-medium">API base URL</p>
						<code className="block rounded-md bg-muted px-3 py-2 text-xs">
							{apiBaseUrl()}
						</code>
					</div>
					<div className="space-y-1">
						<p className="font-medium">Workspace ID (X-Tenant-Id)</p>
						<code className="block rounded-md bg-muted px-3 py-2 text-xs">
							{workspace?.id ?? "No active workspace"}
						</code>
					</div>
					<div className="space-y-1">
						<p className="font-medium">Service key (X-Service-Key)</p>
						<p className="text-muted-foreground">
							Stored in <code>omnibase/.env.local</code> as{" "}
							<code>OMNIBASE_SERVICE_KEY</code>. App mode sends the same key as{" "}
							<code>X-App-Key</code> with <code>X-User-Id</code> and{" "}
							<code>X-Tenant-Id</code> headers.
						</p>
					</div>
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
