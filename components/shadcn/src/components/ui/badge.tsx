import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
	"inline-flex w-fit shrink-0 items-center gap-1 rounded-sm border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3",
	{
		variants: {
			variant: {
				outline: "text-muted-foreground",
				success:
					"border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
				warning:
					"border-amber-600/30 bg-amber-600/10 text-amber-700 dark:text-amber-400",
				destructive: "border-destructive/30 bg-destructive/10 text-destructive",
			},
		},
		defaultVariants: { variant: "outline" },
	},
);

function Badge({
	className,
	variant,
	...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
	return (
		<span
			data-slot="badge"
			className={cn(badgeVariants({ variant }), className)}
			{...props}
		/>
	);
}

export { Badge, badgeVariants };
