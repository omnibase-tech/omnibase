import { Show, Slot, useStore } from "@builder.io/mitosis";

export interface PopoverProps {
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	align?: "start" | "center" | "end";
	/** Classes for the popover panel */
	className?: string;
	children?: any;
}

// Controlled popover panel. Put it next to its trigger inside an element with
// `relative`, and toggle `open` from the trigger. Clicking outside calls
// onOpenChange(false).
export default function Popover(props: PopoverProps) {
	const state = useStore({
		close() {
			props.onOpenChange?.(false);
		},

		alignClass() {
			if (props.align === "end") return "right-0";
			if (props.align === "center") return "left-1/2 -translate-x-1/2";
			return "left-0";
		},
	});

	return (
		<Show when={!!props.open}>
			<div class="contents">
				{/** biome-ignore lint/a11y/noStaticElementInteractions:intentional no button since its a click field outside */}
				{/** biome-ignore lint/a11y/useKeyWithClickEvents: intentional */}
				<div class="fixed inset-0 z-40" onClick={() => state.close()} />
				<div
					data-slot="popover-content"
					class={`bg-popover text-popover-foreground absolute top-full z-50 mt-1 w-72 rounded-md border p-4 shadow-md outline-hidden ${state.alignClass()} ${props.className || ""}`}
				>
					<Slot />
				</div>
			</div>
		</Show>
	);
}
