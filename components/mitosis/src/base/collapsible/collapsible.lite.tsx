import { Slot, useStore } from "@builder.io/mitosis";

export interface CollapsibleProps {
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	className?: string;
	children?: any;
}

// Built on the native <details> element: no JavaScript needed to toggle.
export default function Collapsible(props: CollapsibleProps) {
	const state = useStore({
		handleToggle(event: any) {
			// React also calls this when a nested collapsible toggles
			if (event.target !== event.currentTarget) return;
			props.onOpenChange?.(event.target.open);
		},
	});

	return (
		<details
			data-slot="collapsible"
			open={props.open}
			onToggle={(event) => state.handleToggle(event)}
			class={props.className || ""}
		>
			<Slot />
		</details>
	);
}
