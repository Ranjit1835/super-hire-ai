// =============================================
// Centralized Pricing Configuration
// =============================================
// All prices in smallest currency unit (paise for INR, cents for USD)
// Display prices are formatted strings shown to users

export type Currency = "INR" | "USD";

export interface PriceEntry {
  amount: number;       // smallest unit (paise / cents)
  display: string;      // e.g. "₹99" or "$4"
}

export interface PricingTable {
  currency: Currency;
  symbol: string;
  RESUME_FIX: PriceEntry;
  /** Resume Fix when the analysis read the resume as a student / fresher one (India only cheaper). */
  RESUME_FIX_STUDENT: PriceEntry;
  RESUME_BUILD: PriceEntry;
  // Pricing v2 (2026-11-30)
  PRO_MONTH: PriceEntry;          // 30-day pass, no auto-renew
  PRO_STUDENT_MONTH: PriceEntry;
  INTERVIEW_PACK_5: PriceEntry;
  PROFILE_OPTIMIZATION: PriceEntry;
  AUTO_APPLY_STARTER: PriceEntry; // per 30 days
  AUTO_APPLY_PRO: PriceEntry;     // per 30 days
  // Studio passes: SINGLE = 7 days, WEEKLY = 30 days, YEARLY = 90 days (keys kept from v1)
  STUDIO_SINGLE: PriceEntry;
  STUDIO_WEEKLY: PriceEntry;
  STUDIO_YEARLY: PriceEntry;
  // Legacy (no longer on sale on the site; old flows still read them)
  AI_INTERVIEW: PriceEntry;
  COMBO_PLAN: PriceEntry;
  UNLIMITED_PLAN: PriceEntry;
  UNLIMITED_STUDENT: PriceEntry;
  ONE_TIME_FIX: PriceEntry;
  RESUME_BUILDER: PriceEntry;
  MOCK_INTERVIEW: PriceEntry;
  EARLY_BIRD_ACCESS: PriceEntry;
}

// Must equal supabase/functions/_shared/prices.ts (supabase/tests/unit/prices.test.ts checks).
const INR_PRICING: PricingTable = {
  currency: "INR",
  symbol: "₹",
  RESUME_FIX:           { amount: 14900,  display: "₹149" },
  RESUME_FIX_STUDENT:   { amount: 9900,   display: "₹99" },
  RESUME_BUILD:         { amount: 29900,  display: "₹299" },
  PRO_MONTH:            { amount: 49900,  display: "₹499" },
  PRO_STUDENT_MONTH:    { amount: 29900,  display: "₹299" },
  INTERVIEW_PACK_5:     { amount: 149900, display: "₹1,499" },
  PROFILE_OPTIMIZATION: { amount: 149900, display: "₹1,499" },
  AUTO_APPLY_STARTER:   { amount: 299900, display: "₹2,999" },
  AUTO_APPLY_PRO:       { amount: 599900, display: "₹5,999" },
  STUDIO_SINGLE:        { amount: 14900,  display: "₹149" },
  STUDIO_WEEKLY:        { amount: 59900,  display: "₹599" },
  STUDIO_YEARLY:        { amount: 149900, display: "₹1,499" },
  AI_INTERVIEW:         { amount: 49900,  display: "₹499" },
  COMBO_PLAN:           { amount: 59900,  display: "₹599" },
  UNLIMITED_PLAN:       { amount: 199900, display: "₹1,999" },
  UNLIMITED_STUDENT:    { amount: 149900, display: "₹1,499" },
  ONE_TIME_FIX:         { amount: 14900,  display: "₹149" },
  RESUME_BUILDER:       { amount: 29900,  display: "₹299" },
  MOCK_INTERVIEW:       { amount: 49900,  display: "₹499" },
  EARLY_BIRD_ACCESS:    { amount: 149900, display: "₹1,499" },
};

const USD_PRICING: PricingTable = {
  currency: "USD",
  symbol: "$",
  RESUME_FIX:           { amount: 899,   display: "$8.99" },
  RESUME_FIX_STUDENT:   { amount: 899,   display: "$8.99" },
  RESUME_BUILD:         { amount: 899,   display: "$8.99" },
  PRO_MONTH:            { amount: 2399,  display: "$23.99" },
  PRO_STUDENT_MONTH:    { amount: 1499,  display: "$14.99" },
  INTERVIEW_PACK_5:     { amount: 4999,  display: "$49.99" },
  PROFILE_OPTIMIZATION: { amount: 4899,  display: "$48.99" },
  AUTO_APPLY_STARTER:   { amount: 9899,  display: "$98.99" },
  AUTO_APPLY_PRO:       { amount: 17899, display: "$178.99" },
  STUDIO_SINGLE:        { amount: 899,   display: "$8.99" },
  STUDIO_WEEKLY:        { amount: 1899,  display: "$18.99" },
  STUDIO_YEARLY:        { amount: 4499,  display: "$44.99" },
  AI_INTERVIEW:         { amount: 1699,  display: "$16.99" },
  COMBO_PLAN:           { amount: 1900,  display: "$19" },
  UNLIMITED_PLAN:       { amount: 3900,  display: "$39" },
  UNLIMITED_STUDENT:    { amount: 2900,  display: "$29" },
  ONE_TIME_FIX:         { amount: 899,   display: "$8.99" },
  RESUME_BUILDER:       { amount: 899,   display: "$8.99" },
  MOCK_INTERVIEW:       { amount: 1699,  display: "$16.99" },
  EARLY_BIRD_ACCESS:    { amount: 2900,  display: "$29" },
};

export const PRICING: Record<Currency, PricingTable> = {
  INR: INR_PRICING,
  USD: USD_PRICING,
};

/** Detect currency based on user's timezone/locale. India → INR, everyone else → USD. */
export function detectCurrency(): Currency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (tz.startsWith("Asia/Kolkata") || tz.startsWith("Asia/Calcutta")) return "INR";
    const locale = navigator.language || "";
    if (locale.startsWith("hi") || locale === "en-IN") return "INR";
  } catch {
    // fallback
  }
  return "USD";
}

/** Get the pricing table for a currency */
export function getPricing(currency?: Currency): PricingTable {
  return PRICING[currency || detectCurrency()];
}

/** Format amount from smallest unit to display string */
export function formatPrice(amount: number, currency: Currency): string {
  const divisor = currency === "INR" ? 100 : 100;
  const symbol = currency === "INR" ? "₹" : "$";
  const value = amount / divisor;
  if (currency === "INR" && value >= 1000) {
    return `${symbol}${value.toLocaleString("en-IN")}`;
  }
  return `${symbol}${Number.isInteger(value) ? value : value.toFixed(2)}`;
}

/** The Resume Fix price for this resume: student / fresher resumes get the student price.
 *  Same rule as fixAmount() in supabase/functions/_shared/prices.ts. */
export function fixPrice(pricing: PricingTable, resumeType: string | null | undefined): PriceEntry {
  return resumeType === "STUDENT" ? pricing.RESUME_FIX_STUDENT : pricing.RESUME_FIX;
}
