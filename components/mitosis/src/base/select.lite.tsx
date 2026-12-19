import { For, Show, useStore } from "@builder.io/mitosis";

export interface SelectOption {
	value: string;
	label: string;
	disabled?: boolean;
}

export interface SelectProps {
	options: SelectOption[];
	value?: string;
	name?: string;
	id?: string;
	placeholder?: string;
	disabled?: boolean;
	className?: string;
	onChange?: (value: string) => void;
}

export default function Select(props: SelectProps) {
	const state = useStore({
		handleChange(event: any) {
			const next: string = event.target.value;
			event.target.value = props.value ?? "";
			props.onChange?.(next);
		},
	});

	return (
		<select
			class={`select ${props.className || ""}`}
			id={props.id}
			name={props.name}
			disabled={props.disabled}
			value={props.value ?? ""}
			onChange={(event) => state.handleChange(event)}
		>
			<Show when={props.placeholder}>
				<option value="" disabled>
					{props.placeholder}
				</option>
			</Show>
			<For each={props.options}>
				{(option) => (
					<option
						key={option.value}
						value={option.value}
						disabled={option.disabled}
					>
						{option.label}
					</option>
				)}
			</For>
		</select>
	);
}
