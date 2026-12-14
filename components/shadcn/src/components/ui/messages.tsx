import type { AuthFlowUI, UiText } from "@omnibase/sdk";
import * as React from "react";
import { cn } from "../../lib/utils";
import { Alert, AlertDescription } from "./alert";

interface MessagesProps {
	flow?: { ui?: AuthFlowUI };
	className?: string;
}

const getMessageVariant = (type: string) => {
	switch (type) {
		case "error":
			return "destructive";
		case "success":
			return "success";
		case "info":
			return "info";
		case "11184809":
			return "warning";
		default:
			return "default";
	}
};

const Messages = React.forwardRef<HTMLDivElement, MessagesProps>(
	({ flow, className, ...props }, ref) => {
		if (!flow?.ui) return null;

		const allMessages: UiText[] = [];

		if (flow.ui.messages) {
			allMessages.push(...flow.ui.messages);
		}

		flow.ui.nodes.forEach((node) => {
			if (node.messages) {
				allMessages.push(...node.messages);
			}
		});

		if (allMessages.length === 0) return null;

		return (
			<div
				ref={ref}
				className={cn("w-full max-w-md mx-auto space-y-2 mb-4", className)}
				{...props}
			>
				{allMessages.map((message) => (
					<Alert key={message.id} variant={getMessageVariant(message.type)}>
						<AlertDescription>{message.text}</AlertDescription>
					</Alert>
				))}
			</div>
		);
	},
);

Messages.displayName = "Messages";

export type { AuthFlowUI as Flow, UiText as UiMessage };
export { Messages };
