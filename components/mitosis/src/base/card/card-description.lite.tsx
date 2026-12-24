import { Slot } from "@builder.io/mitosis";

export interface CardDescriptionProps {
	className?: string;
	children?: any;
}

export default function CardDescription(props: CardDescriptionProps) {
	return (
		<div
			data-slot="card-description"
			class={`text-muted-foreground text-sm ${props.className || ""}`}
		>
			<Slot />
		</div>
	);
}
