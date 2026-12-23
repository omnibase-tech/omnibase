export interface CheckboxProps {
	checked?: boolean;
	id?: string;
	name?: string;
	value?: string;
	label?: string;
	disabled?: boolean;
	required?: boolean;
	ariaInvalid?: boolean;
	className?: string;
	onCheckedChange?: (checked: boolean) => void;
}

export default function Checkbox(props: CheckboxProps) {
	return (
		<div class="flex gap-2 items-center">
			<span
				data-slot="checkbox"
				class={`relative inline-flex size-4 shrink-0 ${props.className || ""}`}
			>
				<input
					type="checkbox"
					id={props.id}
					name={props.name}
					value={props.value}
					checked={props.checked}
					disabled={props.disabled}
					required={props.required}
					aria-invalid={props.ariaInvalid}
					onChange={(event) => props.onCheckedChange?.(event.target.checked)}
					class="peer border-input dark:bg-input/30 checked:bg-primary checked:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 cursor-pointer appearance-none rounded-sm border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
				/>
				<svg
					data-slot="checkbox-indicator"
					class="text-primary-foreground pointer-events-none absolute inset-0 m-auto hidden size-3.5 peer-checked:block"
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="3"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<title>checkmark</title>
					<path d="M20 6 9 17l-5-5" />
				</svg>
			</span>
			{props.label ? (
				<span class={`${props.disabled ? "text-muted-foreground" : ""}`}>
					{props.label}
				</span>
			) : null}
		</div>
	);
}
