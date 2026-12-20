import { For, Show } from "@builder.io/mitosis";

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
	onChange?: (value: string) => void;
}

export default function Select(props: SelectProps) {
	return (
		<select
			class="select"
			id={props.id}
			name={props.name}
			disabled={props.disabled}
			value={props.value ?? ""}
			onChange={(event) => props.onChange?.(event.target.value)}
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
