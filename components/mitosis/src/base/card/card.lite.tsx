import { Slot } from "@builder.io/mitosis";

export interface CardProps {
	className?: string;
	children?: any;
}

export default function Card(props: CardProps) {
	return (
		<div
			data-slot="card"
			class={`bg-card text-card-foreground flex flex-col gap-6 rounded-sm border py-6 ${props.className || ""}`}
		>
			<Slot />
		</div>
	);
}
