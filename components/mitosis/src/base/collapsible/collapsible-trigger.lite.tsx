import { Slot } from "@builder.io/mitosis";

export interface CollapsibleTriggerProps {
	className?: string;
	children?: any;
}

export default function CollapsibleTrigger(props: CollapsibleTriggerProps) {
	return (
		<summary
			data-slot="collapsible-trigger"
			class={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${props.className || ""}`}
		>
			<Slot />
		</summary>
	);
}
