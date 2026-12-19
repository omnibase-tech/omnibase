import { Show } from "@builder.io/mitosis";

export type CardSize = "default" | "sm";

export interface CardProps {
	/** Heading shown in the card header */
	title?: string;
	/** Muted text below the title */
	description?: string;
	/** Card density, `sm` uses tighter spacing */
	size?: CardSize;
	/** Additional CSS classes */
	className?: string;
	children?: any;
}

export default function Card(props: CardProps) {
	return (
		<div
			class={`card ${props.className || ""}`}
			data-size={props.size || "default"}
		>
			<Show when={props.title || props.description}>
				<header>
					<Show when={props.title}>
						<h2>{props.title}</h2>
					</Show>
					<Show when={props.description}>
						<p>{props.description}</p>
					</Show>
				</header>
			</Show>
			<section>{props.children}</section>
		</div>
	);
}
