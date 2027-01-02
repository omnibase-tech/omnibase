/// <reference types="bun" />
import { expect, test } from "bun:test";
import { mockRecoveryCodeFlow, mockRecoveryFlow } from "./stories/recovery";
import type { AuthFlowForm } from "./types";
import { findResendButton, findSubmitButton } from "./utils";

const nodes = (flow: unknown) => (flow as AuthFlowForm).ui.nodes;

test("asks for an email first, with nothing to resend", () => {
	expect(findSubmitButton(nodes(mockRecoveryFlow))?.attributes.name).toBe(
		"method",
	);
	expect(findResendButton(nodes(mockRecoveryFlow))).toBeUndefined();
});

test("keeps the resend button apart from the submit button", () => {
	const code = nodes(mockRecoveryCodeFlow);
	expect(findSubmitButton(code)?.meta.label?.text).toBe("Continue");
	expect(findSubmitButton([...code].reverse())?.meta.label?.text).toBe(
		"Continue",
	);
	expect(findResendButton(code)?.meta.label?.text).toBe("Resend code");
});
