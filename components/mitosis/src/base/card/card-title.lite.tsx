import { Slot } from "@builder.io/mitosis";

export interface CardTitleProps {
	className?: string;
	children?: any;
}

export default function CardTitle(props: CardTitleProps) {
	return (
		<div
			data-slot="card-title"
			class={`leading-none font-semibold ${props.className || ""}`}
		>
			<Slot />
		</div>
	);
}
