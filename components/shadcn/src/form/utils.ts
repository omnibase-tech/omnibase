import {
	type AuthFlowInputAttributes,
	type FlowNode,
	isUiNodeInputAttributes,
} from "./types";

const TYPE_ORDER: Record<string, number> = {
	hidden: 0,
	text: 1,
	email: 1,
	password: 1,
	checkbox: 1,
	submit: 2,
};

export function uiNodeKey(node: FlowNode): string {
	const attrs = node.attributes as {
		name?: string;
		type?: string;
		value?: unknown;
		src?: string;
		text?: string | { text?: string };
	};

	if (typeof attrs.name === "string") {
		const type = attrs.type ?? node.type;
		const value = attrs.value == null ? "" : String(attrs.value);
		return `${node.group}:${attrs.name}:${type}:${value}`;
	}

	if (typeof attrs.src === "string") {
		return `${node.group}:img:${attrs.src}`;
	}

	const label = node.meta?.label;
	if (label?.id != null) {
		return `${node.group}:${node.type}:${label.id}`;
	}

	if (typeof attrs.text === "string") {
		return `${node.group}:text:${attrs.text}`;
	}

	if (attrs.text && typeof attrs.text === "object" && attrs.text.text) {
		return `${node.group}:text:${attrs.text.text}`;
	}

	return `${node.group}:${node.type}:${label?.text ?? ""}`;
}

export function sortNodes(nodes: FlowNode[]): FlowNode[] {
	return [...nodes].sort((a, b) => {
		const aIsInput = isUiNodeInputAttributes(a.attributes);
		const bIsInput = isUiNodeInputAttributes(b.attributes);

		if (!aIsInput && !bIsInput) return 0;
		if (!aIsInput) return 1;
		if (!bIsInput) return -1;

		const aAttrs = a.attributes as AuthFlowInputAttributes;
		const bAttrs = b.attributes as AuthFlowInputAttributes;

		const aOrder = TYPE_ORDER[aAttrs.type] ?? 1;
		const bOrder = TYPE_ORDER[bAttrs.type] ?? 1;

		return aOrder - bOrder;
	});
}

export function findSubmitButton(nodes: FlowNode[]): FlowNode | undefined {
	return nodes.find(
		(node) =>
			isUiNodeInputAttributes(node.attributes) &&
			node.attributes.type === "submit" &&
			node.attributes.name !== "email",
	);
}

export function findResendButton(nodes: FlowNode[]): FlowNode | undefined {
	return nodes.find(
		(node) =>
			isUiNodeInputAttributes(node.attributes) &&
			node.attributes.type === "submit" &&
			node.attributes.name === "email",
	);
}

export function findAnchorNode(nodes: FlowNode[]): FlowNode | undefined {
	return nodes.find((node) => node.type === "a");
}

export function filterInputNodes(nodes: FlowNode[]): FlowNode[] {
	return nodes.filter(
		(node) =>
			isUiNodeInputAttributes(node.attributes) &&
			node.attributes.type !== "submit" &&
			node.attributes.type !== "hidden",
	);
}

export function findCsrfToken(nodes: FlowNode[]): FlowNode | undefined {
	return nodes.find(
		(node) =>
			isUiNodeInputAttributes(node.attributes) &&
			node.attributes.name === "csrf_token",
	);
}

export function groupNodesByGroup(
	nodes: FlowNode[],
): Record<string, FlowNode[]> {
	return nodes.reduce(
		(groups, node) => {
			const group = node.group || "default";
			if (!groups[group]) {
				groups[group] = [];
			}
			groups[group].push(node);
			return groups;
		},
		{} as Record<string, FlowNode[]>,
	);
}
