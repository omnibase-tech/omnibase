import { Slot } from "@builder.io/mitosis";

export interface CardContentProps {
	className?: string;
	children?: any;
}

export default function CardContent(props: CardContentProps) {
	return (
		<div data-slot="card-content" class={`px-6 ${props.className || ""}`}>
			<Slot />
		</div>
	);
}
