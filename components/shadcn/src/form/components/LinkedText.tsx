const LINK_PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)/g;

export function safeHref(href: string): string | undefined {
	if (href.startsWith("/") && !href.startsWith("//")) return href;
	try {
		const url = new URL(href);
		return url.protocol === "https:" || url.protocol === "http:"
			? url.toString()
			: undefined;
	} catch {
		return undefined;
	}
}

export type TextPart = { offset: number; text: string; href?: string };

export function parseLinkedText(text: string): TextPart[] {
	const parts: TextPart[] = [];
	let last = 0;
	for (const match of text.matchAll(LINK_PATTERN)) {
		const [whole, label, href] = match;
		const start = match.index ?? 0;
		if (start > last) {
			parts.push({ offset: last, text: text.slice(last, start) });
		}
		const safe = safeHref(href);
		parts.push(
			safe
				? { offset: start, text: label, href: safe }
				: { offset: start, text: whole },
		);
		last = start + whole.length;
	}
	if (last < text.length) parts.push({ offset: last, text: text.slice(last) });
	return parts;
}

export function LinkedText({ text }: { text: string }) {
	return (
		<>
			{parseLinkedText(text).map((part) =>
				part.href ? (
					<a
						key={part.offset}
						href={part.href}
						target="_blank"
						rel="noopener noreferrer"
						className="underline underline-offset-4 hover:text-primary"
					>
						{part.text}
					</a>
				) : (
					<span key={part.offset}>{part.text}</span>
				),
			)}
		</>
	);
}
