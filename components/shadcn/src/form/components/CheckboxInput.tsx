import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { type FlowNode, isUiNodeInputAttributes } from "../types";
import { LinkedText } from "./LinkedText";

type CheckboxInputProps = {
	node: FlowNode;
};

export function isCheckboxNode(node: FlowNode): boolean {
	return (
		isUiNodeInputAttributes(node.attributes) &&
		node.attributes.type === "checkbox"
	);
}

export function CheckboxInput({ node }: CheckboxInputProps) {
	if (!isUiNodeInputAttributes(node.attributes)) {
		return null;
	}

	const { name, value, required, disabled } = node.attributes;
	const checked = value === true || value === "true";

	return (
		<div className="flex items-start gap-3">
			<Checkbox
				id={name}
				name={name}
				value="true"
				defaultChecked={checked}
				required={required}
				disabled={disabled}
				className="mt-0.5"
			/>
			<Label htmlFor={name} className="block text-sm font-normal leading-snug">
				<LinkedText text={node.meta.label?.text ?? name} />
				{required && <span className="text-destructive ml-1">*</span>}
			</Label>
		</div>
	);
}
