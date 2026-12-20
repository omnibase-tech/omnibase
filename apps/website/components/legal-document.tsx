import Link from "next/link";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
	h2: ({ children }) => (
		<h2 className="mt-12 mb-4 scroll-m-20 font-semibold text-2xl tracking-tight">
			{children}
		</h2>
	),
	p: ({ children }) => (
		<p className="my-4 text-muted-foreground leading-7">{children}</p>
	),
	strong: ({ children }) => (
		<strong className="font-semibold text-foreground">{children}</strong>
	),
	ul: ({ children }) => (
		<ul className="my-4 ml-6 list-disc space-y-2 text-muted-foreground">
			{children}
		</ul>
	),
	ol: ({ children }) => (
		<ol className="my-4 ml-6 list-decimal space-y-2 text-muted-foreground">
			{children}
		</ol>
	),
	li: ({ children }) => <li className="leading-7">{children}</li>,
	a: ({ href = "", children }) => (
		<Link
			href={href}
			className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
		>
			{children}
		</Link>
	),
	table: ({ children }) => (
		<div className="my-6 w-full overflow-x-auto">
			<table className="w-full border-collapse text-sm">{children}</table>
		</div>
	),
	th: ({ children }) => (
		<th className="border-b px-3 py-2 text-left font-semibold">{children}</th>
	),
	td: ({ children }) => (
		<td className="border-b px-3 py-2 align-top text-muted-foreground">
			{children}
		</td>
	),
};

export function LegalDocument({
	title,
	effectiveDate,
	content,
}: {
	title: string;
	effectiveDate: string;
	content: string;
}) {
	return (
		<article className="container mx-auto max-w-3xl px-4 py-16 md:py-24">
			<h1 className="font-bold text-4xl tracking-tight">{title}</h1>
			<p className="mt-3 text-muted-foreground text-sm">
				Effective {effectiveDate}
			</p>
			<Markdown remarkPlugins={[remarkGfm]} components={components}>
				{content}
			</Markdown>
		</article>
	);
}
