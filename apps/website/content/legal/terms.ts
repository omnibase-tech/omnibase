export const termsEffectiveDate = "20 December 2026";

export const terms = `
These Terms are an agreement between you and **Phoenix Solutions Group Pty Ltd** (ACN 687 521 473, ABN 32 687 521 473) trading as **Omnibase** ("Omnibase", "we", "us"). They cover your use of the Omnibase dashboard, managed hosting, APIs, CLI and SDKs (the "Service"). If you accept these Terms on behalf of an organization, you confirm you have authority to bind it, and "you" means that organization.

The open-source Omnibase software you run yourself is licensed under its repository licence (Apache 2.0), not these Terms. These Terms apply to the hosted Service we operate.

## 1. Accounts

1.1 You must give accurate details and keep your login credentials, API keys and service keys secure. You are responsible for everything done under your account and keys.

1.2 You must be at least 18, or the age of majority where you live.

1.3 Tell us promptly at [security@omnibase.tech](mailto:security@omnibase.tech) if you think your account or keys have been compromised.

## 2. The Service

2.1 Omnibase provides hosted projects and branches. These can include Postgres databases, authentication, permissions, object storage, email sending, payments through Stripe Connect, workers, cron jobs, queues, custom domains and environment variables.

2.2 We may change, add or remove features. If a change materially reduces paid functionality you rely on, we will give you reasonable notice.

2.3 The Service is currently in beta. Beta, preview and experimental features are provided as-is and may change or be withdrawn at any time.

## 3. Free plan and inactive projects

3.1 We may offer a free plan with usage limits.

3.2 Free projects with no activity for **30 days** may be deleted. Before that, we email warnings at about 14, 21 and 29 days of inactivity. Deleted projects and their data cannot be recovered.

## 4. Fees and billing

4.1 Paid plans are billed through Stripe in advance. Usage above your plan's included allowance (for example compute, storage, bandwidth and emails sent) is billed in arrears.

4.2 Fees are in the currency shown at checkout and include GST where it applies. You authorize us to charge your payment method on file.

4.3 If a payment fails, we may suspend paid features after **7 days'** notice.

4.4 Fees are non-refundable, except where the law requires a refund or these Terms say otherwise.

4.5 We may change prices with at least **30 days'** notice. New prices apply from your next billing period.

## 5. Your content and your end users

5.1 You keep all rights to the data, code and content you upload to or process through the Service ("Customer Data"). You give us a limited licence to host, copy, process and transmit Customer Data only to provide and secure the Service.

5.2 You are responsible for your own applications and your relationship with your end users. That includes your own terms and privacy policy, any consent you need (including consent fields you configure in your identity schema), and a lawful basis for the data you process.

5.3 Where we process personal data on your behalf, the Data Processing Addendum in **Schedule 2** applies.

## 6. Acceptable use

You must follow the Acceptable Use Policy in **Schedule 1**. We may suspend or remove content or projects that breach it. Where practical, we will give you notice first.

## 7. Payments through Stripe Connect

If you use Omnibase Payments, you also agree to the Stripe Connected Account Agreement. Stripe processes those payments, not us. We are not responsible for Stripe's decisions about your account, payouts or disputes.

## 8. Security and backups

8.1 We take reasonable technical and organizational security measures, described in Schedule 2.

8.2 We keep database backups for about **7 days** for disaster recovery. They are not a guaranteed restore service. You are responsible for keeping your own backups of important data.

## 9. Open-source components

The Service includes open-source software such as Ory Kratos and Keto, Postgres and Kubernetes components, each under its own licence. Nothing in these Terms limits your rights under those licences.

## 10. Suspension and termination

10.1 You may stop using the Service and delete your projects at any time. Paid plans cancel at the end of the current billing period.

10.2 We may suspend or terminate your access if you materially breach these Terms, if you don't pay, or if your use creates a security or legal risk or harms the Service or others.

10.3 When you delete a project, we delete its data immediately. Database backups expire within about 7 days on their normal cycle. We keep data only where the law requires us to.

## 11. Warranties and disclaimers

11.1 Nothing in these Terms excludes, restricts or modifies any guarantee, right or remedy you have under the Australian Consumer Law or any other law that cannot be excluded.

11.2 Subject to clause 11.1, the Service is provided "as is" and "as available". To the extent the law allows, we disclaim all implied warranties, including merchantability, fitness for a particular purpose and non-infringement. We don't guarantee the Service will be uninterrupted or error-free.

## 12. Limitation of liability

12.1 To the extent the law allows, neither party is liable for indirect, consequential, special or punitive damages, or for loss of profits, revenue or data.

12.2 To the extent the law allows, our total liability under these Terms is limited to the greater of the fees you paid us in the **12 months** before the claim and **AUD 100**. Where the Australian Consumer Law applies, our liability for failing to comply with a consumer guarantee is limited to resupplying the services or paying the cost of having them resupplied.

12.3 These limits do not apply to your payment obligations, your indemnity, or liability that cannot be limited by law.

## 13. Indemnity

You will defend and indemnify us against third-party claims arising from your Customer Data, your applications, or your breach of Schedule 1.

## 14. Changes to these Terms

We may update these Terms. For material changes we will give notice by email or in the dashboard, and we may ask you to accept the new version before you continue using the dashboard. The version you accepted is recorded against your account.

## 15. General

15.1 These Terms are governed by the laws of New South Wales, Australia. Each party submits to the non-exclusive jurisdiction of the courts of New South Wales.

15.2 Neither party may assign these Terms without the other's consent, except as part of a merger or sale of the business.

15.3 If any part of these Terms is unenforceable, the rest still applies.

15.4 These Terms, including the Schedules and the [Privacy Policy](/privacy), are the entire agreement between us about the Service.

15.5 Contact: [legal@omnibase.tech](mailto:legal@omnibase.tech).

## Schedule 1: Acceptable Use Policy

You must not use the Service to:

1. Break any law, or infringe anyone's intellectual property, privacy or other rights.
2. Host or distribute malware, phishing pages, child sexual abuse material, content that promotes violence or terrorism, or non-consensual intimate imagery.
3. Send spam, unsolicited bulk email, or email to lists not obtained with consent. You must handle bounces and complaints promptly. We may suspend email sending if your bounce or complaint rates exceed our email provider's limits.
4. Attack, probe or scan any system without authorization, including Omnibase, other customers' projects and third parties, or carry out denial-of-service attacks.
5. Mine cryptocurrency, run open proxies, VPN exit nodes or anonymizers, or use resources in a way that degrades the Service for others.
6. Get around usage limits, billing or tenant isolation, or access another customer's data.
7. Resell the Service as a standalone hosting product without our written agreement.
8. Process special-category or highly regulated data (for example health data or payment card data) without telling us first and confirming the Service meets your obligations. Card payments must go through Stripe and must not be stored by you on the Service.

Report abuse to [abuse@omnibase.tech](mailto:abuse@omnibase.tech).

## Schedule 2: Data Processing Addendum

This Addendum applies where we process personal data on your behalf as part of the Service ("Customer Personal Data"), under the Australian Privacy Act 1988, the GDPR, the UK GDPR and other applicable data protection laws.

**1. Roles.** You are the controller. We are the processor, or a sub-processor where you are yourself a processor.

**2. Instructions.** We process Customer Personal Data only to provide the Service, on your documented instructions. These Terms and your configuration of the Service are your instructions. We will tell you if we think an instruction breaks the law. The only exception is where the law requires otherwise.

**3. Details of processing.**

- *Subject matter:* hosting and operating your Omnibase projects.
- *Duration:* the term of the agreement, plus the deletion period in clause 10.3.
- *Data subjects:* your end users, staff and contacts.
- *Categories of data:* whatever you store, typically identifiers, email addresses, authentication data and app data in your database or storage.
- *Special categories:* none, unless you have told us under Schedule 1, item 8.

**4. Confidentiality.** Personnel with access to Customer Personal Data are bound by confidentiality obligations.

**5. Security.** We maintain appropriate measures, including:

- encryption in transit (TLS) and encrypted storage of credentials and secrets;
- isolation of each project in its own namespace, with separate database credentials;
- support for Postgres row-level security;
- least-privilege access;
- logging and monitoring, with application logs kept for about 7 days and metrics for about 90 days;
- regular database backups, kept for about 7 days.

**6. Sub-processors.** You authorize the sub-processors listed in our [Privacy Policy](/privacy). We will make reasonable efforts to give you notice before adding or replacing one. While the Service is in beta, we may do this at short notice; after beta, we will give at least 14 days' notice. You can object on reasonable grounds. If we can't resolve your objection, you may terminate the affected Service. We impose data protection terms on each sub-processor and remain responsible for them.

**7. International transfers.** Customer Personal Data is hosted in the United States and may be processed in other countries where our sub-processors operate. Where required, transfers rely on the EU Standard Contractual Clauses (Module 2 or 3) and the UK Addendum, which are incorporated by reference.

**8. Data subject requests.** Taking into account the nature of the processing, we will help you respond to requests from data subjects. You can handle most requests yourself through the Service's APIs.

**9. Breach notification.** We will notify you without undue delay, and within 72 hours of becoming aware of a personal data breach affecting Customer Personal Data, with the information we reasonably have.

**10. Assistance.** We will reasonably assist with data protection impact assessments and consultations with regulators.

**11. Deletion.** When the Service ends, we delete Customer Personal Data as set out in clause 10.3.

**12. Audits.** We will make available the information reasonably needed to show we comply with this Addendum. If that information is not enough, you may audit us no more than once a year, with 30 days' notice and at your own cost.
`;
