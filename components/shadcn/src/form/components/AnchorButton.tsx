import { Button } from "@/components/ui/button";
import type { FlowNode } from "../types";

type AnchorButtonProps = {
	node: FlowNode;
	variant?: "default" | "outline";
	className?: string;
};

export function AnchorButton({
	node,
	variant = "default",
	className = "w-full",
}: AnchorButtonProps) {
	const href = node.attributes.href;
	if (node.type !== "a" || !href) {
		return null;
	}

	const buttonText =
		node.attributes.title?.text || node.meta?.label?.text || "Continue";

	return (
		<Button variant={variant} className={className} asChild>
			<a href={href}>{buttonText}</a>
		</Button>
	);
}
