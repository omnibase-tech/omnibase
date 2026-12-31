import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const SIGNATURE_TOLERANCE_SECONDS = 300;

function verifyStripeSignature(
	payload: string,
	header: string | null,
	secret: string,
): boolean {
	if (!header) return false;
	let timestamp: string | null = null;
	const signatures: string[] = [];
	for (const part of header.split(",")) {
		const separator = part.indexOf("=");
		if (separator === -1) continue;
		const key = part.slice(0, separator).trim();
		const value = part.slice(separator + 1).trim();
		if (key === "t") timestamp = value;
		if (key === "v1") signatures.push(value);
	}
	if (!timestamp || signatures.length === 0) return false;
	const timestampNumber = Number(timestamp);
	if (
		!Number.isFinite(timestampNumber) ||
		Math.abs(Date.now() / 1000 - timestampNumber) > SIGNATURE_TOLERANCE_SECONDS
	) {
		return false;
	}
	const expected = createHmac("sha256", secret)
		.update(`${timestamp}.${payload}`)
		.digest("hex");
	const expectedBuffer = Buffer.from(expected);
	return signatures.some((signature) => {
		const candidate = Buffer.from(signature);
		return (
			candidate.length === expectedBuffer.length &&
			timingSafeEqual(candidate, expectedBuffer)
		);
	});
}

export async function POST(request: Request) {
	const secret = process.env.STRIPE_WEBHOOK_SECRET;
	if (!secret?.startsWith("whsec_")) {
		return NextResponse.json(
			{ error: "STRIPE_WEBHOOK_SECRET is not configured" },
			{ status: 500 },
		);
	}
	const payload = await request.text();
	if (
		!verifyStripeSignature(
			payload,
			request.headers.get("stripe-signature"),
			secret,
		)
	) {
		return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
	}

	let event: { id?: string; type?: string; account?: string };
	try {
		event = JSON.parse(payload) as typeof event;
	} catch {
		return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
	}

	process.stdout.write(
		`${JSON.stringify({
			level: "info",
			message: "stripe.webhook.received",
			event_id: event.id,
			event_type: event.type,
			account: event.account,
		})}\n`,
	);

	return NextResponse.json({ received: true });
}
