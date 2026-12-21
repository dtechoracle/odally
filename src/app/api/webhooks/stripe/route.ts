import { NextResponse } from "next/server";
import { fulfillPaymentOrder } from "@/lib/credits";
import { verifyStripeWebhookSignature } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const sig = request.headers.get("stripe-signature");

    if (!verifyStripeWebhookSignature(rawBody, sig)) {
      return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    if (event.type === "checkout.session.completed") {
      const session = event.data?.object;
      const reference = session?.client_reference_id || session?.metadata?.reference;
      if (reference && session?.payment_status === "paid") {
        await fulfillPaymentOrder({ reference, provider: "stripe" });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[Stripe Webhook] Error:", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
