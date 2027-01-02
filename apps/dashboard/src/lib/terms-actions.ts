"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/server";
import { hasAcceptedTerms, TERMS_TRAIT } from "@/lib/terms";

export type AcceptTermsState = { error?: string };

const SAVE_ERROR = "We couldn't save your answer. Please try again.";

export async function acceptTerms(
	_state: AcceptTermsState,
	formData: FormData,
): Promise<AcceptTermsState> {
	if (formData.get("accepted") !== "on") {
		return { error: "Tick the box to continue." };
	}

	try {
		const omnibase = await createClient();
		const { identity } = await omnibase.auth.getSession();
		const flow = await omnibase.auth.createSettingsFlow({});
		const result = await omnibase.auth.submitSettingsFlow({
			id: flow.id,
			body: {
				method: "profile",
				traits: { ...identity.traits, [TERMS_TRAIT]: true },
			},
		});
		if (!hasAcceptedTerms(result.flow?.identity?.traits)) {
			return { error: SAVE_ERROR };
		}
	} catch (error) {
		console.error("Accepting the terms failed:", error);
		return { error: SAVE_ERROR };
	}

	revalidatePath("/", "layout");
	return {};
}
