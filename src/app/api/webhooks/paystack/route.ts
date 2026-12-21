import { NextResponse } from "next/server";
import { fulfillPaymentOrder } from "@/lib/credits";
import { verifyPaystackWebhookSignature } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const sig = request.headers.get("x-paystack-signature");

    if (!verifyPaystackWebhookSignature(rawBody, sig)) {
      return NextResponse.json({ error: "Invalid Paystack signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    if (event.event === "charge.success") {
      const reference = event.data?.reference;
      if (reference && event.data?.status === "success") {
        await fulfillPaymentOrder({ reference, provider: "paystack" });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[Paystack Webhook] Error:", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
