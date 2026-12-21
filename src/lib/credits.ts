import { prisma } from "@/lib/prisma";

export const STARTER_FREE_CREDITS = 60;
export const CREDITS_PER_MINUTE = 1;
export const AI_SUMMARY_CREDITS = 5;
export const MIN_CREDITS_TO_SCHEDULE = 1;

export interface CreditPack {
  id: "starter" | "pro" | "scale";
  name: string;
  credits: number;
  priceUsd: number;
  priceUsdCents: number;
  badge?: string;
  description: string;
  highlights: string[];
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Starter Pack",
    credits: 200,
    priceUsd: 9,
    priceUsdCents: 900,
    description: "Great for solo founders testing recurring weekly calls.",
    highlights: [
      "Up to 200 live meeting minutes",
      "Video, document & talking-point presentations",
      "Credits never expire",
    ],
  },
  {
    id: "pro",
    name: "Pro Pack",
    credits: 650,
    priceUsd: 24,
    priceUsdCents: 2400,
    badge: "Most Popular",
    description: "Built for regular product demos, client check-ins & Q&A.",
    highlights: [
      "Up to 650 live meeting minutes",
      "Live voice & chat Q&A + keyword alerts",
      "AI executive summaries & follow-up drafts",
    ],
  },
  {
    id: "scale",
    name: "Scale Pack",
    credits: 2000,
    priceUsd: 59,
    priceUsdCents: 5900,
    badge: "Best Value",
    description: "High-volume credit bundle for teams and frequent presenters.",
    highlights: [
      "Up to 2,000 live meeting minutes",
      "Lowest per-minute cost ($0.0295 / credit)",
      "Priority execution queue",
    ],
  },
];

export function getCreditPack(packId: string): CreditPack | undefined {
  return CREDIT_PACKS.find((p) => p.id === packId);
}

/**
 * Ensures the user has a starter bonus transaction recorded if they are brand new
 * or predate the credit ledger rollout.
 */
export async function ensureStarterCredits(userId: string) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, creditBalance: true, totalCreditsUsed: true },
    });
    if (!user) throw new Error("User not found");

    const existingTxCount = await tx.creditTransaction.count({
      where: { userId },
    });

    if (existingTxCount === 0) {
      await tx.creditTransaction.create({
        data: {
          userId,
          amount: user.creditBalance,
          balanceAfter: user.creditBalance,
          type: "signup_bonus",
          description: `Welcome starter bonus (${user.creditBalance} free credits)`,
        },
      });
    }

    return user;
  });
}

/**
 * Checks whether a user has at least `minCredits` available.
 */
export async function requireCredits(userId: string, minCredits = MIN_CREDITS_TO_SCHEDULE) {
  const user = await ensureStarterCredits(userId);
  return {
    ok: user.creditBalance >= minCredits,
    balance: user.creditBalance,
  };
}

/**
 * Deducts credits atomically and records an auditable CreditTransaction entry.
 * Clamps deduction to available balance so completed live sessions settle cleanly.
 */
export async function deductCredits(params: {
  userId: string;
  amount: number;
  type: "meeting_attendance" | "ai_summary";
  description: string;
  meetingId?: string;
}) {
  const { userId, amount, type, description, meetingId } = params;
  const requested = Math.max(0, Math.round(amount));
  if (requested === 0) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { creditBalance: true },
    });
    return { charged: 0, balanceAfter: user?.creditBalance ?? 0 };
  }

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { creditBalance: true, totalCreditsUsed: true },
    });
    if (!user) throw new Error("User not found");

    const charged = Math.min(user.creditBalance, requested);
    const balanceAfter = user.creditBalance - charged;

    await tx.user.update({
      where: { id: userId },
      data: {
        creditBalance: balanceAfter,
        totalCreditsUsed: user.totalCreditsUsed + charged,
      },
    });

    if (charged > 0) {
      await tx.creditTransaction.create({
        data: {
          userId,
          amount: -charged,
          balanceAfter,
          type,
          description,
          meetingId: meetingId || null,
        },
      });
    }

    return { charged, balanceAfter };
  });
}

/**
 * Idempotently settles a verified Stripe or Paystack PaymentOrder and adds credits.
 */
export async function fulfillPaymentOrder(params: {
  reference: string;
  provider: "stripe" | "paystack";
}) {
  const { reference, provider } = params;

  return prisma.$transaction(async (tx) => {
    const order = await tx.paymentOrder.findUnique({
      where: { reference },
    });
    if (!order) {
      throw new Error(`Payment order ${reference} not found`);
    }

    if (order.status === "completed") {
      const user = await tx.user.findUnique({
        where: { id: order.userId },
        select: { creditBalance: true },
      });
      return {
        alreadyFulfilled: true,
        creditsAdded: 0,
        balanceAfter: user?.creditBalance ?? 0,
        order,
      };
    }

    const updatedOrder = await tx.paymentOrder.update({
      where: { id: order.id },
      data: {
        status: "completed",
        completedAt: new Date(),
      },
    });

    const user = await tx.user.update({
      where: { id: order.userId },
      data: {
        creditBalance: { increment: order.credits },
      },
      select: { creditBalance: true },
    });

    const pack = getCreditPack(order.packId);
    await tx.creditTransaction.create({
      data: {
        userId: order.userId,
        amount: order.credits,
        balanceAfter: user.creditBalance,
        type: "topup",
        description: `${pack?.name || order.packId} top-up via ${provider === "stripe" ? "Stripe" : "Paystack"} (+${order.credits} credits)`,
        paymentRef: reference,
      },
    });

    return {
      alreadyFulfilled: false,
      creditsAdded: order.credits,
      balanceAfter: user.creditBalance,
      order: updatedOrder,
    };
  });
}
