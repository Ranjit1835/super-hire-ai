// Referral links: hiresume.in/?ref=CODE. The code is kept on this device for 30 days and applied the
// first time the visitor is signed in (the server only accepts it for accounts under 14 days old).
const KEY = "hiresume_ref";
const KEEP_DAYS = 30;
const CODE = /^[A-Za-z0-9]{6,16}$/;

export function captureReferralCode(search: string): void {
  try {
    const code = new URLSearchParams(search).get("ref");
    if (code && CODE.test(code)) localStorage.setItem(KEY, JSON.stringify({ code: code.toUpperCase(), at: Date.now() }));
  } catch { /* storage unavailable */ }
}

export function pendingReferralCode(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { code, at } = JSON.parse(raw) as { code?: string; at?: number };
    if (!code || !at || now - at > KEEP_DAYS * 86_400_000) { localStorage.removeItem(KEY); return null; }
    return code;
  } catch { return null; }
}

export function clearReferralCode(): void {
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}

export const referralLink = (code: string) => `https://hiresume.in/?ref=${code}`;

/** Minimum payout, in paise / cents (request_referral_payout enforces the same). */
export const MIN_PAYOUT: Record<"INR" | "USD", number> = { INR: 50000, USD: 1000 };
