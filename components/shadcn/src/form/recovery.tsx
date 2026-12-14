import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Messages } from "../components/ui/messages";
import { FormInput } from "./components/FormInput";
import { HiddenInput } from "./components/HiddenInput";
import { SubmitButton } from "./components/SubmitButton";
import type { AuthFlowForm } from "./types";
import {
	filterInputNodes,
	findCsrfToken,
	findSubmitButton,
	groupNodesByGroup,
	sortNodes,
	uiNodeKey,
} from "./utils";

export type RecoveryFormProps = {
	flow: AuthFlowForm;
	Header?: React.ReactNode;
	onSubmit?: string | ((formData: FormData) => void | Promise<void>);
};

export function RecoveryForm({ flow, Header, onSubmit }: RecoveryFormProps) {
	const nodesByGroup = groupNodesByGroup(flow.ui.nodes);
	const csrfToken = findCsrfToken(flow.ui.nodes);
	const formAction = onSubmit ?? flow.ui.action;
	const formMethod =
		typeof formAction === "string" ? flow.ui.method : undefined;

	const codeNodes = nodesByGroup.code || [];
	const linkNodes = nodesByGroup.link || [];

	// Recovery typically uses either code or link method
	const activeNodes = codeNodes.length > 0 ? codeNodes : linkNodes;

	// Get input fields and submit button
	const inputNodes = filterInputNodes(sortNodes(activeNodes));
	const submitButton = findSubmitButton(sortNodes(activeNodes));

	return (
		<div>
			<Messages flow={flow} />
			<Card className="w-full max-w-md mx-auto">
				{Header && (
					<CardHeader>
						<CardTitle className="text-center pb-1">{Header}</CardTitle>
					</CardHeader>
				)}

				<CardContent>
					<form action={formAction} method={formMethod}>
						<div className="space-y-4">
							{csrfToken && <HiddenInput node={csrfToken} />}

							{inputNodes.map((node) => (
								<FormInput key={uiNodeKey(node)} node={node} />
							))}

							{submitButton && <SubmitButton node={submitButton} />}
						</div>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
