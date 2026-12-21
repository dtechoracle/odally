"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Coins,
  CreditCard,
  Globe,
  Loader2,
  Sparkles,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { cn } from "@/lib/utils";

interface CreditPackItem {
  id: string;
  name: string;
  credits: number;
  priceUsd: number;
  badge?: string;
  description: string;
  highlights: string[];
  paystack?: {
    currency: string;
    amount: number;
  };
}

interface TransactionItem {
  id: string;
  amount: number;
  balanceAfter: number;
  type: string;
  description: string;
  meetingId?: string | null;
  createdAt: string;
}

function formatPaystackPrice(paystack?: { currency: string; amount: number }) {
  if (!paystack) return "";
  const major = paystack.amount / 100;
  if (paystack.currency === "NGN") {
    return `₦${major.toLocaleString()}`;
  }
  return `$${major.toLocaleString()}`;
}

function BillingPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [totalCreditsUsed, setTotalCreditsUsed] = useState<number>(0);
  const [rates, setRates] = useState({ starterFreeCredits: 60, creditsPerMinute: 1, aiSummaryCredits: 5 });
  const [packs, setPacks] = useState<CreditPackItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [configuredProviders, setConfiguredProviders] = useState({ stripe: false, paystack: false });
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const loadBilling = useCallback(async () => {
    try {
      const res = await fetch("/api/billing/status");
      if (res.ok) {
        const data = await res.json();
        setCreditBalance(data.creditBalance ?? 0);
        setTotalCreditsUsed(data.totalCreditsUsed ?? 0);
        if (data.rates) setRates(data.rates);
        setPacks(data.packs || []);
        setTransactions(data.transactions || []);
        if (data.configuredProviders) setConfiguredProviders(data.configuredProviders);
      }
    } catch (err) {
      console.error("Failed to fetch billing status:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  // Verify redirect return from Stripe or Paystack
  useEffect(() => {
    const paymentState = searchParams.get("payment");
    const provider = searchParams.get("provider");
    const reference = searchParams.get("ref") || searchParams.get("reference") || searchParams.get("trxref");
    const sessionId = searchParams.get("session_id");

    if (paymentState === "cancelled") {
      setBanner({ type: "info", text: "Checkout was cancelled. No charge was made." });
      router.replace("/dashboard/billing");
      return;
    }

    if (paymentState === "success" && provider && reference) {
      setBanner({ type: "info", text: "Verifying your payment..." });
      fetch("/api/billing/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, reference, sessionId }),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || "Payment verification failed");
          setBanner({
            type: "success",
            text: data.alreadyFulfilled
              ? "Payment confirmed — your credits are already in your balance."
              : `Payment verified! +${data.creditsAdded} credits added to your account.`,
          });
          window.dispatchEvent(new Event("odally:credits-updated"));
          await loadBilling();
        })
        .catch((err) => {
          setBanner({ type: "error", text: err?.message || "Could not verify payment." });
        })
        .finally(() => {
          router.replace("/dashboard/billing");
        });
    }
  }, [searchParams, router, loadBilling]);

  const handleCheckout = async (packId: string, provider: "stripe" | "paystack") => {
    const key = `${packId}:${provider}`;
    setCheckingOut(key);
    setBanner(null);

    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId, provider }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || "Failed to initialize checkout");
      }
      window.location.href = data.checkoutUrl;
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Checkout unavailable right now." });
      setCheckingOut(null);
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Billing &amp; Credits</h1>
            <p className="text-sm text-slate-500 mt-1">
              Pay-as-you-go credits for live meeting attendance and AI post-meeting recaps.
            </p>
          </div>
          <Badge variant="outline" className="border-sky-200 bg-sky-50 text-[#087c9f] px-3 py-1 text-xs font-semibold">
            {rates.creditsPerMinute} credit / min live · {rates.aiSummaryCredits} credits / AI summary
          </Badge>
        </div>

        {banner && (
          <div
            className={cn(
              "rounded-xl border px-4 py-3 text-sm font-medium flex items-center gap-2.5",
              banner.type === "success" && "border-emerald-200 bg-emerald-50 text-emerald-800",
              banner.type === "error" && "border-red-200 bg-red-50 text-red-800",
              banner.type === "info" && "border-sky-200 bg-sky-50 text-sky-900"
            )}
          >
            {banner.type === "error" ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <Sparkles className="h-4 w-4 shrink-0" />}
            <span>{banner.text}</span>
          </div>
        )}

        {/* Balance + Rate Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-sky-200 bg-sky-50/40">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-[#087c9f]">
                Available Credits
              </CardDescription>
              <CardTitle className="text-4xl font-bold text-slate-900 flex items-center gap-2.5">
                <Coins className="h-7 w-7 text-[#159fc5]" />
                {loading ? "—" : creditBalance.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600">
              Enough for ~{loading ? "—" : Math.floor(creditBalance / Math.max(1, rates.creditsPerMinute))} minutes of live agent attendance.
            </CardContent>
          </Card>

          <Card className="border-slate-200/80">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Credits Used
              </CardDescription>
              <CardTitle className="text-4xl font-bold text-slate-900">
                {loading ? "—" : totalCreditsUsed.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-500">
              Failed calls are never charged—only completed meeting minutes and generated AI summaries.
            </CardContent>
          </Card>

          <Card className="border-slate-200/80">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Credit Usage Rates
              </CardDescription>
              <CardTitle className="text-lg font-bold text-slate-900">Transparent Metering</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-slate-400" /> Live agent attendance</span>
                <strong className="text-slate-900">{rates.creditsPerMinute} credit / min</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-slate-400" /> AI summary &amp; email draft</span>
                <strong className="text-slate-900">{rates.aiSummaryCredits} credits</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>New user starter bonus</span>
                <strong className="text-emerald-700">{rates.starterFreeCredits} free credits</strong>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Credit Packs */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Top Up Credits</h2>
              <p className="text-xs text-slate-500">Credits never expire. Pay globally via Stripe or with local cards/transfers via Paystack.</p>
            </div>
            {(!configuredProviders.stripe || !configuredProviders.paystack) && (
              <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1">
                {!configuredProviders.stripe && !configuredProviders.paystack
                  ? "Add STRIPE_SECRET_KEY / PAYSTACK_SECRET_KEY in .env to go live"
                  : !configuredProviders.stripe
                  ? "Stripe key not set in .env"
                  : "Paystack key not set in .env"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {packs.map((pack) => {
              const isPopular = pack.id === "pro";
              return (
                <Card
                  key={pack.id}
                  className={cn(
                    "flex flex-col justify-between relative overflow-hidden",
                    isPopular ? "border-sky-400 shadow-sm" : "border-slate-200/80"
                  )}
                >
                  {isPopular && <div className="h-1 w-full bg-[#38c6ec]" />}
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-lg">{pack.name}</CardTitle>
                      {pack.badge && (
                        <Badge className="bg-sky-50 text-[#087c9f] border-sky-200 text-[11px]">
                          {pack.badge}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-baseline gap-2 pt-2">
                      <span className="text-3xl font-bold text-slate-900">${pack.priceUsd}</span>
                      <span className="text-sm font-semibold text-[#159fc5]">
                        {pack.credits.toLocaleString()} credits
                      </span>
                    </div>
                    {pack.paystack && (
                      <p className="text-[11px] text-slate-400">
                        Paystack checkout: {formatPaystackPrice(pack.paystack)} ({pack.paystack.currency})
                      </p>
                    )}
                    <CardDescription className="pt-1 text-xs">{pack.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-slate-600">
                    {pack.highlights.map((item) => (
                      <div key={item} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </CardContent>
                  <CardFooter className="flex flex-col gap-2 pt-2">
                    <Button
                      type="button"
                      className="w-full bg-black text-white hover:bg-slate-800 text-xs"
                      disabled={checkingOut !== null}
                      onClick={() => handleCheckout(pack.id, "stripe")}
                    >
                      {checkingOut === `${pack.id}:stripe` ? (
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <CreditCard className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Pay ${pack.priceUsd} with Card (Stripe)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full text-xs"
                      disabled={checkingOut !== null}
                      onClick={() => handleCheckout(pack.id, "paystack")}
                    >
                      {checkingOut === `${pack.id}:paystack` ? (
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Pay with Paystack ({formatPaystackPrice(pack.paystack)})
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Usage & Credit Ledger */}
        <Card className="border-slate-200/80">
          <CardHeader>
            <CardTitle className="text-lg">Usage &amp; Credit History</CardTitle>
            <CardDescription className="text-xs">
              Every signup bonus, top-up, live meeting attendance charge, and AI summary deduction.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : transactions.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No credit activity recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {transactions.map((tx) => {
                  const isCredit = tx.amount > 0;
                  return (
                    <div key={tx.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
                            isCredit ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {isCredit ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate">{tx.description}</p>
                          <p className="text-xs text-slate-400">
                            {new Date(tx.createdAt).toLocaleString()} · Balance after: {tx.balanceAfter} credits
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "font-bold text-sm shrink-0 tabular-nums",
                          isCredit ? "text-emerald-700" : "text-slate-800"
                        )}
                      >
                        {isCredit ? `+${tx.amount}` : tx.amount} credits
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <BillingPageContent />
    </Suspense>
  );
}
