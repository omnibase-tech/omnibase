"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Messages } from "../components/ui/messages";
import { AnchorButton } from "./components/AnchorButton";
import { FormInput } from "./components/FormInput";
import { HiddenInput } from "./components/HiddenInput";
import { PinInput } from "./components/PinInput";
import { SubmitButton } from "./components/SubmitButton";
import type { AuthFlowForm } from "./types";
import {
	filterInputNodes,
	findAnchorNode,
	findCsrfToken,
	findSubmitButton,
	groupNodesByGroup,
	sortNodes,
	uiNodeKey,
} from "./utils";

export type VerificationFormProps = {
	flow: AuthFlowForm;
	Header?: React.ReactNode;
	autoRedirect?: boolean;
	onNavigate?: (href: string) => void | Promise<void>;
	onSubmit?: string | ((formData: FormData) => void | Promise<void>);
};

export function VerificationForm({
	flow,
	Header,
	autoRedirect = true,
	onNavigate,
	onSubmit,
}: VerificationFormProps) {
	const nodesByGroup = groupNodesByGroup(flow.ui.nodes);
	const csrfToken = findCsrfToken(flow.ui.nodes);
	const formAction = onSubmit ?? flow.ui.action;
	const formMethod =
		typeof formAction === "string" ? flow.ui.method : undefined;

	const codeNodes = nodesByGroup.code || [];

	// Get input fields and submit button/anchor from code group
	const inputNodes = filterInputNodes(sortNodes(codeNodes));
	const submitButton = findSubmitButton(sortNodes(codeNodes));
	const anchorNode = findAnchorNode(sortNodes(codeNodes));

	// Auto-redirect when an anchor node is present, delegated to the host.
	React.useEffect(() => {
		if (
			autoRedirect &&
			onNavigate &&
			anchorNode &&
			anchorNode.type === "a" &&
			"href" in anchorNode.attributes
		) {
			const href = anchorNode.attributes.href;
			if (href) {
				void onNavigate(href);
			}
		}
	}, [autoRedirect, anchorNode, onNavigate]);

	return (
		<div>
			<Messages flow={flow} />
			<Card className="w-full max-w-md mx-auto">
				<CardHeader>
					<CardTitle className="text-center pb-1">
						{Header || "Verification Code"}
					</CardTitle>
				</CardHeader>

				<CardContent>
					<form action={formAction} method={formMethod}>
						<div className="space-y-4">
							{csrfToken && <HiddenInput node={csrfToken} />}

							{inputNodes.map((node) => {
								// Use PinInput for verification code, FormInput for others
								const isCodeInput =
									"name" in node.attributes && node.attributes.name === "code";

								// Get the initial value from node attributes if available
								const initialValue =
									isCodeInput && "value" in node.attributes
										? String(node.attributes.value || "")
										: "";

								return isCodeInput ? (
									<PinInput
										key={uiNodeKey(node)}
										node={node}
										length={6}
										initialValue={initialValue}
									/>
								) : (
									<FormInput key={uiNodeKey(node)} node={node} />
								);
							})}

							{submitButton && <SubmitButton node={submitButton} />}
							{!submitButton && anchorNode && (
								<AnchorButton node={anchorNode} />
							)}
						</div>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
