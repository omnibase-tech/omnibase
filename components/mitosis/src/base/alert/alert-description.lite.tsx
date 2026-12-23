import { Slot } from "@builder.io/mitosis";

export interface AlertDescriptionProps {
	className?: string;
	children?: any;
}

export default function AlertDescription(props: AlertDescriptionProps) {
	return (
		<div
			data-slot="alert-description"
			class={`text-sm [&_p]:leading-relaxed ${props.className || ""}`}
		>
			<Slot />
		</div>
	);
}
