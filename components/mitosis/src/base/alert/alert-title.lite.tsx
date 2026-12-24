import { Slot } from "@builder.io/mitosis";

export interface AlertTitleProps {
	className?: string;
	children?: any;
}

export default function AlertTitle(props: AlertTitleProps) {
	return (
		<h5
			data-slot="alert-title"
			class={`mb-1 font-medium leading-none tracking-tight ${props.className || ""}`}
		>
			<Slot />
		</h5>
	);
}
