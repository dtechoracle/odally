import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { v4 as uuidv4 } from "uuid";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { getCreditPack } from "@/lib/credits";
import {
  createPaystackCheckout,
  createStripeCheckoutSession,
  getAppBaseUrl,
  getPaystackChargeAmount,
} from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, email: true },
    });
    if (!user?.email) {
      return NextResponse.json({ error: "User email is required for checkout" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const { packId, provider } = body as { packId?: string; provider?: "stripe" | "paystack" };

    const pack = packId ? getCreditPack(packId) : undefined;
    if (!pack) {
      return NextResponse.json({ error: "Invalid credit pack selected" }, { status: 400 });
    }

    if (provider !== "stripe" && provider !== "paystack") {
      return NextResponse.json({ error: "Invalid payment provider" }, { status: 400 });
    }

    const reference = `odally_${provider}_${uuidv4().replace(/-/g, "").slice(0, 18)}`;
    const baseUrl = getAppBaseUrl(request.url);

    if (provider === "stripe") {
      if (!process.env.STRIPE_SECRET_KEY) {
        return NextResponse.json(
          { error: "Stripe is not configured yet. Add STRIPE_SECRET_KEY to your environment variables." },
          { status: 503 }
        );
      }

      await prisma.paymentOrder.create({
        data: {
          userId: user.id,
          provider: "stripe",
          reference,
          packId: pack.id,
          credits: pack.credits,
          amountUsdCents: pack.priceUsdCents,
          currency: "USD",
          amountPaid: pack.priceUsdCents,
          status: "pending",
        },
      });

      const checkout = await createStripeCheckoutSession({
        pack,
        userId: user.id,
        userEmail: user.email,
        reference,
        baseUrl,
      });

      return NextResponse.json({
        checkoutUrl: checkout.checkoutUrl,
        reference,
      });
    }

    if (!process.env.PAYSTACK_SECRET_KEY) {
      return NextResponse.json(
        { error: "Paystack is not configured yet. Add PAYSTACK_SECRET_KEY to your environment variables." },
        { status: 503 }
      );
    }

    const paystackAmount = getPaystackChargeAmount(pack);
    await prisma.paymentOrder.create({
      data: {
        userId: user.id,
        provider: "paystack",
        reference,
        packId: pack.id,
        credits: pack.credits,
        amountUsdCents: pack.priceUsdCents,
        currency: paystackAmount.currency,
        amountPaid: paystackAmount.amount,
        status: "pending",
      },
    });

    const checkout = await createPaystackCheckout({
      pack,
      userId: user.id,
      userEmail: user.email,
      reference,
      baseUrl,
    });

    return NextResponse.json({
      checkoutUrl: checkout.checkoutUrl,
      reference,
    });
  } catch (error: any) {
    console.error("[Billing Checkout] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to start checkout" },
      { status: 500 }
    );
  }
}
