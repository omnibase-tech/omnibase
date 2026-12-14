import { Button } from "@/components/ui/button";
import {
	type AuthFlowInputAttributes,
	type FlowNode,
	isUiNodeInputAttributes,
} from "../types";
import { Divider } from "./Divider";
import { HiddenInput } from "./HiddenInput";
import { getProviderIcon } from "./provider-icons";

type OidcGroupProps = {
	nodes: FlowNode[];
	flowAction?: string | ((formData: FormData) => void | Promise<void>);
	flowMethod?: string;
	csrfToken: FlowNode | undefined;
	groupIndex: number;
	groupName: string;
};

export function OidcGroup({
	nodes,
	flowAction,
	flowMethod,
	csrfToken,
	groupIndex,
	groupName,
}: OidcGroupProps) {
	const submitButtons = nodes.filter(
		(node) =>
			isUiNodeInputAttributes(node.attributes) &&
			node.attributes.type === "submit",
	);

	return (
		<div>
			{groupIndex > 0 && <Divider withText />}

			<div className="space-y-3">
				{submitButtons.map((node) => {
					const attrs = node.attributes as AuthFlowInputAttributes;
					const Icon = getProviderIcon(attrs.value);

					return (
						<form
							key={`${groupName}-${attrs.name}-${String(attrs.value ?? "")}`}
							action={flowAction}
							method={flowMethod}
							className="w-full"
						>
							{csrfToken && <HiddenInput node={csrfToken} />}
							<Button
								type="submit"
								name={attrs.name}
								value={attrs.value}
								variant="outline"
								className="capitalize w-full"
								disabled={attrs.disabled}
							>
								{Icon && <Icon />}
								{node.meta?.label?.text ?? `Continue with ${attrs.value}`}
							</Button>
						</form>
					);
				})}
			</div>
		</div>
	);
}
