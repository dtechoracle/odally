import crypto from "crypto";
import type { CreditPack } from "@/lib/credits";

export function getAppBaseUrl(requestUrl?: string): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXTAUTH_URL ||
    process.env.APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (requestUrl) {
    const u = new URL(requestUrl);
    return `${u.protocol}//${u.host}`;
  }
  return "http://localhost:3000";
}

export function getConfiguredProviders() {
  return {
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    paystack: Boolean(process.env.PAYSTACK_SECRET_KEY),
  };
}

/**
 * Create a Stripe Checkout Session via the official Stripe REST API.
 */
export async function createStripeCheckoutSession(params: {
  pack: CreditPack;
  userId: string;
  userEmail: string;
  reference: string;
  baseUrl: string;
}) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }

  const { pack, userId, userEmail, reference, baseUrl } = params;
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("customer_email", userEmail);
  form.set("client_reference_id", reference);
  form.set(
    "success_url",
    `${baseUrl}/dashboard/billing?payment=success&provider=stripe&ref=${encodeURIComponent(reference)}&session_id={CHECKOUT_SESSION_ID}`
  );
  form.set("cancel_url", `${baseUrl}/dashboard/billing?payment=cancelled&provider=stripe`);
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][unit_amount]", String(pack.priceUsdCents));
  form.set("line_items[0][price_data][product_data][name]", `Odally ${pack.name} (${pack.credits} Credits)`);
  form.set("line_items[0][price_data][product_data][description]", pack.description);
  form.set("line_items[0][quantity]", "1");
  form.set("metadata[reference]", reference);
  form.set("metadata[userId]", userId);
  form.set("metadata[packId]", pack.id);
  form.set("metadata[credits]", String(pack.credits));

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  const data = await res.json();
  if (!res.ok || !data?.url) {
    throw new Error(data?.error?.message || "Failed to initialize Stripe checkout.");
  }

  return {
    checkoutUrl: data.url as string,
    sessionId: data.id as string,
  };
}

/**
 * Retrieve and verify a Stripe Checkout Session directly from Stripe API.
 */
export async function retrieveStripeSession(sessionId: string) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) throw new Error("STRIPE_SECRET_KEY is not configured.");

  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || "Could not verify Stripe session.");
  }
  return data;
}

/**
 * Verify Stripe-Signature header using HMAC-SHA256.
 */
export function verifyStripeWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const parts = signatureHeader.split(",");
  let timestamp = "";
  const signatures: string[] = [];
  for (const part of parts) {
    const [k, v] = part.split("=");
    if (k === "t" && v) timestamp = v;
    if (k === "v1" && v) signatures.push(v);
  }
  if (!timestamp || signatures.length === 0) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");

  return signatures.some((sig) => {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

/**
 * Compute Paystack amount in smallest currency unit (kobo for NGN, cents for USD).
 */
export function getPaystackChargeAmount(pack: CreditPack): { currency: string; amount: number } {
  const currency = (process.env.PAYSTACK_CURRENCY || "NGN").toUpperCase();
  if (currency === "USD") {
    return { currency: "USD", amount: pack.priceUsdCents };
  }
  const usdToNgn = Number(process.env.PAYSTACK_USD_TO_NGN || "1550");
  const ngnKobo = Math.round(pack.priceUsd * usdToNgn * 100);
  return { currency: "NGN", amount: ngnKobo };
}

/**
 * Initialize a Paystack checkout transaction.
 */
export async function createPaystackCheckout(params: {
  pack: CreditPack;
  userId: string;
  userEmail: string;
  reference: string;
  baseUrl: string;
}) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }

  const { pack, userId, userEmail, reference, baseUrl } = params;
  const { currency, amount } = getPaystackChargeAmount(pack);

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: userEmail,
      amount,
      currency,
      reference,
      callback_url: `${baseUrl}/dashboard/billing?payment=success&provider=paystack&ref=${encodeURIComponent(reference)}`,
      metadata: {
        reference,
        userId,
        packId: pack.id,
        credits: pack.credits,
      },
    }),
  });

  const data = await res.json();
  if (!res.ok || !data?.status || !data?.data?.authorization_url) {
    throw new Error(data?.message || "Failed to initialize Paystack checkout.");
  }

  return {
    checkoutUrl: data.data.authorization_url as string,
    currency,
    amount,
  };
}

/**
 * Verify a Paystack transaction directly via Paystack REST API.
 */
export async function verifyPaystackTransaction(reference: string) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) throw new Error("PAYSTACK_SECRET_KEY is not configured.");

  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  const data = await res.json();
  if (!res.ok || !data?.status) {
    throw new Error(data?.message || "Could not verify Paystack transaction.");
  }
  return data.data;
}

/**
 * Verify Paystack webhook HMAC-SHA512 signature.
 */
export function verifyPaystackWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha512", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const a = Buffer.from(signatureHeader, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
