// Country of the caller and the currency we charge there: India pays in INR, everyone else USD.
// Supabase's edge doesn't pass a CDN country header (checked 2026-11-30: only cf-connecting-ip),
// so the country comes from the caller's IP via country.is (free, no key, IP not stored by us).
// A CDN header is still used first if one ever appears. Lookups are cached per instance.

type Req = { headers: { get(name: string): string | null } };

const HEADERS = ["cf-ipcountry", "x-country-code", "x-vercel-ip-country", "cloudfront-viewer-country", "x-nf-country"];
const cache = new Map<string, string | null>();

function valid(v: string | null | undefined): string | null {
  const c = v?.trim().toUpperCase();
  // XX = unknown, T1 = Tor (Cloudflare); treat both as "don't know".
  return c && /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : null;
}

export function countryFromHeaders(req: Req): string | null {
  for (const h of HEADERS) {
    const c = valid(req.headers.get(h));
    if (c) return c;
  }
  return null;
}

export function clientIp(req: Req): string | null {
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0];
  const v = ip?.trim();
  return v && /^[0-9a-fA-F:.]{3,45}$/.test(v) ? v : null;
}

export async function countryFromRequest(req: Req, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const fromHeader = countryFromHeaders(req);
  if (fromHeader) return fromHeader;
  const ip = clientIp(req);
  if (!ip) return null;
  if (cache.has(ip)) return cache.get(ip) ?? null;
  let country: string | null = null;
  try {
    const res = await fetchImpl(`https://api.country.is/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) country = valid((await res.json())?.country);
  } catch { /* lookup down or slow: caller falls back */ }
  if (cache.size > 5000) cache.clear();
  cache.set(ip, country);
  return country;
}

export function currencyForCountry(country: string): "INR" | "USD" {
  return country === "IN" ? "INR" : "USD";
}

/** Currency to charge: the caller's country decides when known; otherwise the client's own guess
 *  (its timezone) is used. */
export async function chargeCurrency(req: Req, requested: unknown, fetchImpl: typeof fetch = fetch): Promise<"INR" | "USD"> {
  const c = await countryFromRequest(req, fetchImpl);
  if (c) return currencyForCountry(c);
  return requested === "USD" ? "USD" : "INR";
}
