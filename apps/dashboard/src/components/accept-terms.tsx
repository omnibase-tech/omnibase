"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { type AcceptTermsState, acceptTerms } from "@/lib/terms-actions";

const INITIAL_STATE: AcceptTermsState = {};

export function AcceptTerms() {
	const [state, formAction, pending] = useActionState(
		acceptTerms,
		INITIAL_STATE,
	);

	return (
		<Card className="w-full max-w-md">
			<CardHeader>
				<CardTitle>Accept the terms to continue</CardTitle>
				<CardDescription>
					You only need to do this once for your account.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<form action={formAction} className="space-y-4">
					<div className="flex items-start gap-3">
						<Checkbox
							id="accepted"
							name="accepted"
							className="mt-0.5"
							aria-invalid={Boolean(state.error)}
							aria-describedby={state.error ? "terms-error" : undefined}
						/>
						<label htmlFor="accepted" className="text-sm leading-5">
							I agree to the{" "}
							<a
								href="https://omnibase.tech/terms"
								target="_blank"
								rel="noreferrer"
								className="underline underline-offset-4"
							>
								Terms of Service
							</a>{" "}
							and{" "}
							<a
								href="https://omnibase.tech/privacy"
								target="_blank"
								rel="noreferrer"
								className="underline underline-offset-4"
							>
								Privacy Policy
							</a>
						</label>
					</div>
					{state.error && (
						<p
							id="terms-error"
							role="alert"
							className="text-sm text-destructive"
						>
							{state.error}
						</p>
					)}
					<Button type="submit" className="w-full" disabled={pending}>
						{pending ? "Saving..." : "Continue"}
					</Button>
				</form>
				<form action="/api/auth/logout" method="post">
					<Button type="submit" variant="ghost" className="w-full">
						Sign out
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
