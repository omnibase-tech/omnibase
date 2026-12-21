import Link from "next/link";

export default function AuthLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
			<div className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground lg:flex">
				<Link href="/" className="text-lg font-semibold">
					Omnibase Starter
				</Link>
				<div className="space-y-3">
					<p className="text-3xl font-semibold leading-tight">
						Everything your SaaS needs to get to launch.
					</p>
					<p className="text-sm text-primary-foreground/70">
						Auth, workspaces, billing, storage, and a database-backed resource
						out of the box.
					</p>
				</div>
				<p className="text-xs text-primary-foreground/60">
					Powered by Omnibase
				</p>
			</div>
			<div className="flex items-center justify-center p-6">{children}</div>
		</div>
	);
}
