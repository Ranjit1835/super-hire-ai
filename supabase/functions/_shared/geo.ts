// Country of the caller from the CDN's IP-geolocation header, and the currency we charge there.
// India pays in INR; everyone else in USD. Pure functions so the frontend tests can import them.

const HEADERS = ["cf-ipcountry", "x-country-code", "x-vercel-ip-country", "cloudfront-viewer-country", "x-nf-country"];

export function countryFromRequest(req: { headers: { get(name: string): string | null } }): string | null {
  for (const h of HEADERS) {
    const v = req.headers.get(h)?.trim().toUpperCase();
    // XX = unknown, T1 = Tor (Cloudflare); treat both as "don't know".
    if (v && /^[A-Z]{2}$/.test(v) && v !== "XX" && v !== "T1") return v;
  }
  return null;
}

export function currencyForCountry(country: string): "INR" | "USD" {
  return country === "IN" ? "INR" : "USD";
}

/** Currency to charge: the caller's country decides when the edge knows it; otherwise the client's
 *  own guess (its timezone) is used, as before. */
export function chargeCurrency(req: { headers: { get(name: string): string | null } }, requested: unknown): "INR" | "USD" {
  const c = countryFromRequest(req);
  if (c) return currencyForCountry(c);
  return requested === "USD" ? "USD" : "INR";
}
