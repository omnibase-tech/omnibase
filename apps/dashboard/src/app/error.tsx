"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error }: { error: Error }) {
	useEffect(() => {
		console.error(error);
	}, [error]);

	return (
		<main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
			<h1 className="text-xl font-semibold">This page couldn&apos;t load</h1>
			<p className="max-w-md text-sm text-muted-foreground">
				Something went wrong while loading it. Wait a moment, then try again.
			</p>
			<Button onClick={() => window.location.reload()}>Try again</Button>
		</main>
	);
}
