"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Messages } from "../components/ui/messages";
import { OidcGroup } from "./components/OidcGroup";
import { type AuthFlowForm, isUiNodeInputAttributes } from "./types";
import { findCsrfToken } from "./utils";

export type LoginFormProps = {
	flow: AuthFlowForm;
	onSubmit: string | ((formData: FormData) => void | Promise<void>);
	Header?: React.ReactNode;
	register_url?: string;
	recovery_url?: string;
	variant?: "card" | "plain";
	className?: string;
};

export function LoginForm({
	flow,
	onSubmit,
	Header,
	register_url,
	recovery_url,
	variant = "card",
	className = "",
}: LoginFormProps) {
	const formMethod = typeof onSubmit === "string" ? flow.ui.method : undefined;
	const identifier = flow.ui.nodes.find(
		(n) => n.attributes.name === "identifier",
	)?.attributes.value;

	const oidcProviders = flow.ui.nodes.filter(
		(n) =>
			n.group === "oidc" &&
			isUiNodeInputAttributes(n.attributes) &&
			n.attributes.name === "provider",
	);

	return (
		<div className="w-90 md:w-100">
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

				<CardContent className="space-y-6">
					<Messages flow={flow} />

					<form action={onSubmit} method={formMethod} className="space-y-4">
						<input type="hidden" name="method" value="password" />

						<div className="space-y-2">
							<Label htmlFor="identifier">Email</Label>
							<Input
								id="identifier"
								name="identifier"
								type="text"
								autoComplete="username"
								defaultValue={
									typeof identifier === "string" ? identifier : undefined
								}
								required
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="password">Password</Label>
							<Input
								id="password"
								name="password"
								type="password"
								autoComplete="current-password"
								required
							/>
							{recovery_url && (
								<div className="text-right text-sm">
									<a
										href={recovery_url}
										className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
									>
										Forgot password?
									</a>
								</div>
							)}
						</div>

						<Button type="submit" className="w-full capitalize">
							Sign in
						</Button>
					</form>

					{oidcProviders.length > 0 && (
						<div className="space-y-2">
							<div className="relative py-2">
								<div className="absolute inset-0 flex items-center">
									<span className="w-full border-t" />
								</div>
								<div className="relative flex justify-center text-xs uppercase">
									<span className="bg-card lg:bg-background px-2 text-muted-foreground">
										or
									</span>
								</div>
							</div>
							<OidcGroup
								nodes={oidcProviders}
								flowAction={onSubmit}
								flowMethod={formMethod}
								csrfToken={findCsrfToken(flow.ui.nodes)}
								groupIndex={0}
								groupName="oidc"
							/>
						</div>
					)}

					{register_url && (
						<div className="text-center text-sm">
							Don&apos;t have an account?{" "}
							<a
								href={register_url}
								className="text-primary underline-offset-4 hover:underline font-medium"
							>
								Sign Up
							</a>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
