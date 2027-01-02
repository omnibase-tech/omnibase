import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Messages } from "../components/ui/messages";
import { FormInput } from "./components/FormInput";
import { HiddenInput } from "./components/HiddenInput";
import { SubmitButton } from "./components/SubmitButton";
import type { AuthFlowForm } from "./types";
import {
	filterInputNodes,
	findCsrfToken,
	findResendButton,
	findSubmitButton,
	groupNodesByGroup,
	sortNodes,
	uiNodeKey,
} from "./utils";

export type RecoveryFormProps = {
	flow: AuthFlowForm;
	Header?: React.ReactNode;
	onSubmit?: string | ((formData: FormData) => void | Promise<void>);
	login_url?: string;
	variant?: "card" | "plain";
	className?: string;
};

export function RecoveryForm({
	flow,
	Header,
	onSubmit,
	login_url,
	variant = "card",
	className = "",
}: RecoveryFormProps) {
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
	const resendButton = findResendButton(codeNodes);

	return (
		<div className="w-90 md:w-100 max-w-full mx-auto">
			<Messages flow={flow} />
			<Card
				className={cn(
					"w-full mx-auto",
					variant === "plain" ? "border-none shadow-none" : "",
					className,
				)}
			>
				{Header && (
					<CardHeader>
						<CardTitle className="text-center pb-1">{Header}</CardTitle>
					</CardHeader>
				)}

				<CardContent className="space-y-4">
					<form action={formAction} method={formMethod}>
						<div className="space-y-4">
							{csrfToken && <HiddenInput node={csrfToken} />}

							{inputNodes.map((node) => (
								<FormInput key={uiNodeKey(node)} node={node} />
							))}

							{submitButton && <SubmitButton node={submitButton} />}
						</div>
					</form>

					{resendButton && (
						<form action={formAction} method={formMethod}>
							{csrfToken && <HiddenInput node={csrfToken} />}
							<input type="hidden" name="method" value="code" />
							<SubmitButton node={resendButton} variant="outline" />
						</form>
					)}

					{login_url && (
						<div className="text-center text-sm">
							Remembered your password?{" "}
							<a
								href={login_url}
								className="text-primary underline-offset-4 hover:underline font-medium"
							>
								Sign In
							</a>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
