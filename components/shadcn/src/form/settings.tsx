import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Messages } from "../components/ui/messages";
import { CheckboxInput, isCheckboxNode } from "./components/CheckboxInput";
import {
	type AuthFlowForm,
	type FlowNode,
	isUiNodeInputAttributes,
} from "./types";
import { uiNodeKey } from "./utils";

export type SettingsFormProps = {
	flow: AuthFlowForm;
	Header?: React.ReactNode;
	className?: string;
	sectionClassName?: string;
	onSubmit?: string | ((formData: FormData) => void | Promise<void>);
};

export function SettingsForm({
	flow,
	className,
	sectionClassName,
	onSubmit,
}: SettingsFormProps) {
	const formAction = onSubmit ?? flow.ui.action;
	const formMethod =
		typeof formAction === "string" ? flow.ui.method : undefined;
	const nodesByGroup = flow.ui.nodes.reduce(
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

	const csrfToken = flow.ui.nodes.find(
		(node) =>
			isUiNodeInputAttributes(node.attributes) &&
			node.attributes.name === "csrf_token",
	);

	const settingsGroups = Object.entries(nodesByGroup).filter(
		([group]) => group !== "default" && group !== "oidc",
	);

	const groupTitles: Record<string, string> = {
		profile: "Profile",
		password: "Password",
		totp: "Authenticator App",
		webauthn: "Security Keys",
		lookup_secret: "Backup Recovery Codes",
		passkey: "Passkeys",
	};

	return (
		<div className={cn("space-y-6", className)}>
			<Messages flow={flow} />

			{settingsGroups.map(([groupName, nodes]) => {
				const submitButton = nodes.find(
					(node) =>
						isUiNodeInputAttributes(node.attributes) &&
						node.attributes.type === "submit",
				);

				const inputNodes = nodes.filter(
					(node) =>
						isUiNodeInputAttributes(node.attributes) &&
						node.attributes.type !== "submit" &&
						node.attributes.type !== "hidden",
				);

				const imageNodes = nodes.filter((node) => node.type === "img");
				const textNodes = nodes.filter((node) => node.type === "text");

				return (
					<Card
						key={groupName}
						className={cn("w-full max-w-2xl mx-auto", sectionClassName)}
					>
						<CardHeader>
							<CardTitle>{groupTitles[groupName] || groupName}</CardTitle>
						</CardHeader>
						<CardContent>
							<form action={formAction} method={formMethod}>
								<div className="space-y-4">
									{csrfToken &&
										isUiNodeInputAttributes(csrfToken.attributes) && (
											<input
												name={csrfToken.attributes.name}
												type="hidden"
												value={csrfToken.attributes.value || ""}
												readOnly
											/>
										)}

									{imageNodes.map((node) => {
										if (node.type === "img" && node.attributes.src) {
											return (
												<div
													key={uiNodeKey(node)}
													className="flex justify-center"
												>
													<img
														src={node.attributes.src}
														alt={node.meta.label?.text || "QR Code"}
														width={node.attributes.width}
														height={node.attributes.height}
														className="border rounded-lg"
													/>
												</div>
											);
										}
										return null;
									})}

									{textNodes.map((node) => {
										if (node.type === "text" && node.attributes.text) {
											return (
												<div key={uiNodeKey(node)} className="space-y-2">
													{node.meta.label?.text && (
														<Label className="text-sm text-muted-foreground">
															{node.meta.label.text}
														</Label>
													)}
													<div className="p-3 bg-muted rounded-md font-mono text-sm break-all">
														{node.attributes.text.text}
													</div>
												</div>
											);
										}
										return null;
									})}

									{inputNodes.map((node) => {
										if (isCheckboxNode(node)) {
											return (
												<CheckboxInput key={uiNodeKey(node)} node={node} />
											);
										}
										if (isUiNodeInputAttributes(node.attributes)) {
											return (
												<div key={node.attributes.name} className="space-y-2">
													<Label htmlFor={node.attributes.name}>
														{node.meta.label?.text}
														{node.attributes.required && (
															<span className="text-destructive ml-1">*</span>
														)}
													</Label>
													<Input
														id={node.attributes.name}
														name={node.attributes.name}
														type={node.attributes.type}
														defaultValue={node.attributes.value || ""}
														required={node.attributes.required}
														disabled={node.attributes.disabled}
														autoComplete={node.attributes.autocomplete}
														placeholder={`Enter ${
															node.meta.label?.text?.toLowerCase() ||
															node.attributes.name
														}`}
													/>
												</div>
											);
										}
										return null;
									})}

									{submitButton &&
										isUiNodeInputAttributes(submitButton.attributes) && (
											<Button
												type="submit"
												name={submitButton.attributes.name}
												value={submitButton.attributes.value || ""}
												className="w-full"
												disabled={submitButton.attributes.disabled}
											>
												{submitButton.meta.label?.text ||
													submitButton.attributes.value ||
													"Save"}
											</Button>
										)}
								</div>
							</form>
						</CardContent>
					</Card>
				);
			})}
		</div>
	);
}
