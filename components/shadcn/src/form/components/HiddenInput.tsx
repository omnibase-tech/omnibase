import { type FlowNode, isUiNodeInputAttributes } from "../types";

type HiddenInputProps = {
	node: FlowNode;
};

export function HiddenInput({ node }: HiddenInputProps) {
	if (!isUiNodeInputAttributes(node.attributes)) {
		return null;
	}

	return (
		<input
			name={node.attributes.name}
			type="hidden"
			value={node.attributes.value || ""}
			readOnly
		/>
	);
}
