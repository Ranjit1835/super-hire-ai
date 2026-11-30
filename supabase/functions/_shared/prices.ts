// What each product costs, in the smallest unit (paise / cents). The server charges these; the
// frontend shows src/config/pricing.ts, and supabase/tests/unit/prices.test.ts keeps the two equal.
// Pricing v2 (owner, 2026-11-30): .99 USD prices for the global site, an India price set in INR.
// Studio pass keys keep their old names; their lengths changed: single = 7 days, weekly = 30 days,
// yearly = 90 days (studio-create-session).

export const INR_AMOUNTS: Record<string, number> = {
  RESUME_FIX: 14900, ONE_TIME_FIX: 14900,
  RESUME_BUILD: 29900, RESUME_BUILDER: 29900,
  PRO_MONTH: 49900, PRO_STUDENT_MONTH: 29900,
  INTERVIEW_PACK_5: 149900,
  STUDIO_SINGLE: 14900, STUDIO_WEEKLY: 59900, STUDIO_YEARLY: 149900,
  PROFILE_OPTIMIZATION: 149900, AUTO_APPLY_STARTER: 299900, AUTO_APPLY_PRO: 599900,
  // AI_INTERVIEW / MOCK_INTERVIEW: one voice interview session (owner, 2026-11-30: ₹499 / $16.99).
  // COMBO_PLAN and below: legacy, kept so old links and open orders still price.
  AI_INTERVIEW: 49900, MOCK_INTERVIEW: 49900, COMBO_PLAN: 59900,
  UNLIMITED_PLAN: 199900, EARLY_BIRD_ACCESS: 149900,
};

export const USD_AMOUNTS: Record<string, number> = {
  RESUME_FIX: 899, ONE_TIME_FIX: 899,
  RESUME_BUILD: 899, RESUME_BUILDER: 899,
  PRO_MONTH: 2399, PRO_STUDENT_MONTH: 1499,
  INTERVIEW_PACK_5: 4999,
  STUDIO_SINGLE: 899, STUDIO_WEEKLY: 1899, STUDIO_YEARLY: 4499,
  PROFILE_OPTIMIZATION: 4899, AUTO_APPLY_STARTER: 9899, AUTO_APPLY_PRO: 17899,
  AI_INTERVIEW: 1699, MOCK_INTERVIEW: 1699, COMBO_PLAN: 1900,
  UNLIMITED_PLAN: 3900, EARLY_BIRD_ACCESS: 2900,
};

export const PAYMENT_TYPES = Object.keys(USD_AMOUNTS);

/** Resume Fix for a resume the analysis read as a student / fresher one (owner, 2026-11-30): ₹99 in
 *  India instead of ₹149; abroad the normal price. Not a payment type of its own: create-payment-order
 *  applies it to RESUME_FIX when the analysis being fixed is a student resume. */
export const STUDENT_FIX_AMOUNTS = { INR: 9900, USD: 899 } as const;

export function fixAmount(currency: "INR" | "USD", resumeType: string | null | undefined): number {
  return resumeType === "STUDENT" ? STUDENT_FIX_AMOUNTS[currency] : (currency === "USD" ? USD_AMOUNTS : INR_AMOUNTS).RESUME_FIX;
}

/** Done-for-you services: bought online, then an intake form; sign-in required. */
export const SERVICE_TYPES = new Set(["PROFILE_OPTIMIZATION", "AUTO_APPLY_STARTER", "AUTO_APPLY_PRO"]);
