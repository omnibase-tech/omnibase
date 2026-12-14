import { type FlowNode, isUiNodeInputAttributes } from "../types";
import { sortNodes, uiNodeKey } from "../utils";
import { FormInput } from "./FormInput";
import { HiddenInput } from "./HiddenInput";
import { SubmitButton } from "./SubmitButton";

type DefaultGroupProps = {
	nodes: FlowNode[];
	flowAction?: string | ((formData: FormData) => void | Promise<void>);
	flowMethod?: string;
};

export function DefaultGroup({
	nodes,
	flowAction,
	flowMethod,
}: DefaultGroupProps) {
	const hasVisibleNodes = nodes.some(
		(node) =>
			isUiNodeInputAttributes(node.attributes) &&
			node.attributes.type !== "hidden",
	);

	if (!hasVisibleNodes) {
		return null;
	}

	const sortedNodes = sortNodes(nodes);

	return (
		<form action={flowAction} method={flowMethod}>
			<div className="space-y-4">
				{sortedNodes.map((node) => {
					if (!isUiNodeInputAttributes(node.attributes)) {
						return null;
					}

					const key = uiNodeKey(node);
					const { type } = node.attributes;

					if (type === "hidden") {
						return <HiddenInput key={key} node={node} />;
					}

					if (type === "submit") {
						return <SubmitButton key={key} node={node} />;
					}

					return <FormInput key={key} node={node} />;
				})}
			</div>
		</form>
	);
}
