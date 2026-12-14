import type {
	AuthFlow,
	AuthFlowNode,
	AuthFlowNodeAttributes,
} from "@omnibase/sdk";

export type AuthFlowForm = Pick<AuthFlow, "id" | "ui" | "returnTo">;
export type FlowType = AuthFlowForm;

export type CustomFormProps = {
	flow: AuthFlowForm;
	Header?: React.ReactNode;
};

export type FlowNode = AuthFlowNode;
export type NodesByGroup = Record<string, FlowNode[]>;

export type AuthFlowInputAttributes = AuthFlowNodeAttributes & {
	name: string;
	type: string;
};

export function isUiNodeInputAttributes(
	attributes: AuthFlowNodeAttributes,
): attributes is AuthFlowInputAttributes {
	return (
		typeof attributes === "object" &&
		attributes !== null &&
		"name" in attributes &&
		"type" in attributes
	);
}
