import type * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
	className,
	variant = "default",
	...props
}: React.ComponentProps<"span"> & {
	variant?: "default" | "secondary" | "outline" | "destructive";
}) {
	const variants = {
		default: "bg-primary text-primary-foreground border-transparent",
		secondary: "bg-secondary text-secondary-foreground border-transparent",
		outline: "text-foreground",
		destructive: "bg-destructive text-white border-transparent",
	};
	return (
		<span
			className={cn(
				"inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
				variants[variant],
				className,
			)}
			{...props}
		/>
	);
}
