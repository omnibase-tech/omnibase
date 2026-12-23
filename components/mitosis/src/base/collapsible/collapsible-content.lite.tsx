import { Slot } from "@builder.io/mitosis";

export interface CollapsibleContentProps {
	className?: string;
	children?: any;
}

export default function CollapsibleContent(props: CollapsibleContentProps) {
	return (
		<div
			data-slot="collapsible-content"
			class={` ${props.className || ""}`}
		>
			<Slot />
		</div>
	);
}
