import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal-document";
import { privacy, privacyEffectiveDate } from "@/content/legal/privacy";

export const metadata: Metadata = {
	title: "Privacy Policy | Omnibase",
	description: "How Omnibase collects, uses and protects personal data.",
};

export default function PrivacyPage() {
	return (
		<LegalDocument
			title="Privacy Policy"
			effectiveDate={privacyEffectiveDate}
			content={privacy}
		/>
	);
}
