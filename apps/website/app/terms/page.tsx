import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal-document";
import { terms, termsEffectiveDate } from "@/content/legal/terms";

export const metadata: Metadata = {
	title: "Terms of Service | Omnibase",
	description:
		"Terms of Service for Omnibase, including the Acceptable Use Policy and Data Processing Addendum.",
};

export default function TermsPage() {
	return (
		<LegalDocument
			title="Terms of Service"
			effectiveDate={termsEffectiveDate}
			content={terms}
		/>
	);
}
