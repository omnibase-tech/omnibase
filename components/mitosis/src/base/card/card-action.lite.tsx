import { Slot } from "@builder.io/mitosis";

export interface CardActionProps {
	className?: string;
	children?: any;
}

export default function CardAction(props: CardActionProps) {
	return (
		<div
			data-slot="card-action"
			class={`col-start-2 row-span-2 row-start-1 self-start justify-self-end ${props.className || ""}`}
		>
			<Slot />
		</div>
	);
}
