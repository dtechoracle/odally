import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { fulfillPaymentOrder } from "@/lib/credits";
import { retrieveStripeSession, verifyPaystackTransaction } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { provider, reference, sessionId } = body as {
      provider?: string;
      reference?: string;
      sessionId?: string;
    };

    if (!reference || (provider !== "stripe" && provider !== "paystack")) {
      return NextResponse.json({ error: "Missing payment provider or reference" }, { status: 400 });
    }

    const order = await prisma.paymentOrder.findUnique({ where: { reference } });
    if (!order || order.userId !== user.id) {
      return NextResponse.json({ error: "Payment order not found" }, { status: 404 });
    }

    if (order.status === "completed") {
      const current = await prisma.user.findUnique({
        where: { id: user.id },
        select: { creditBalance: true },
      });
      return NextResponse.json({
        verified: true,
        alreadyFulfilled: true,
        creditsAdded: 0,
        creditBalance: current?.creditBalance ?? 0,
      });
    }

    if (provider === "stripe") {
      if (!sessionId) {
        return NextResponse.json({ error: "Stripe session_id is required" }, { status: 400 });
      }
      const stripeSession = await retrieveStripeSession(sessionId);
      if (
        stripeSession.payment_status !== "paid" ||
        (stripeSession.client_reference_id !== reference &&
          stripeSession.metadata?.reference !== reference)
      ) {
        return NextResponse.json({ error: "Stripe payment not completed yet" }, { status: 400 });
      }
    } else {
      const tx = await verifyPaystackTransaction(reference);
      if (tx.status !== "success" || Number(tx.amount) < order.amountPaid) {
        return NextResponse.json({ error: "Paystack payment not verified as successful" }, { status: 400 });
      }
    }

    const result = await fulfillPaymentOrder({ reference, provider });
    return NextResponse.json({
      verified: true,
      alreadyFulfilled: result.alreadyFulfilled,
      creditsAdded: result.creditsAdded,
      creditBalance: result.balanceAfter,
    });
  } catch (error: any) {
    console.error("[Billing Verify] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Payment verification failed" },
      { status: 500 }
    );
  }
}
