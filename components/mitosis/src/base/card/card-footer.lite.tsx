import { Slot } from "@builder.io/mitosis";

export interface CardFooterProps {
	className?: string;
	children?: any;
}

export default function CardFooter(props: CardFooterProps) {
	return (
		<div
			data-slot="card-footer"
			class={`flex items-center px-6 [.border-t]:pt-6 ${props.className || ""}`}
		>
			<Slot />
		</div>
	);
}
