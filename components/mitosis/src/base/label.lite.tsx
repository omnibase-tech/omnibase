import { Slot } from "@builder.io/mitosis";

export interface LabelProps {
	className?: string;
	htmlFor?: string;
	id?: string;
	children?: any;
}

export default function Label(props: LabelProps) {
	return (
		<label
			data-slot="label"
			id={props.id}
			for={props.htmlFor}
			class={`flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 ${props.className}`}
		>
			<Slot />
		</label>
	);
}
