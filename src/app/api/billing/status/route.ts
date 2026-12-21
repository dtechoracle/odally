import { NextResponse, connection } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import {
  AI_SUMMARY_CREDITS,
  CREDIT_PACKS,
  CREDITS_PER_MINUTE,
  STARTER_FREE_CREDITS,
  ensureStarterCredits,
} from "@/lib/credits";
import { getConfiguredProviders, getPaystackChargeAmount } from "@/lib/payments";

export async function GET() {
  await connection();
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
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const balances = await ensureStarterCredits(user.id);
    const transactions = await prisma.creditTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    const packs = CREDIT_PACKS.map((pack) => ({
      ...pack,
      paystack: getPaystackChargeAmount(pack),
    }));

    return NextResponse.json({
      creditBalance: balances.creditBalance,
      totalCreditsUsed: balances.totalCreditsUsed,
      rates: {
        starterFreeCredits: STARTER_FREE_CREDITS,
        creditsPerMinute: CREDITS_PER_MINUTE,
        aiSummaryCredits: AI_SUMMARY_CREDITS,
      },
      packs,
      transactions,
      configuredProviders: getConfiguredProviders(),
    });
  } catch (error) {
    console.error("[Billing Status] Error:", error);
    return NextResponse.json({ error: "Failed to load billing status" }, { status: 500 });
  }
}
