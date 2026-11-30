import { useEffect, useState } from "react";
import { type Currency, detectCurrency, getPricing, type PricingTable } from "@/config/pricing";

// Prices follow where the visitor is, with no manual switch: India sees INR, everyone else USD.
// The country comes from the `geo` edge function (the CDN's IP geolocation), which is the same rule
// create-payment-order uses to charge, so the price shown is the price paid. When the edge doesn't
// know the country, the browser's timezone decides, as before.

const CACHE_KEY = "hiresume_geo_currency";
const OLD_MANUAL_KEY = "hiresume_currency"; // from the removed INR/USD toggle

/** Public pages are pre-rendered in INR (our main market). The first client render must match that
 * HTML, so the visitor's own currency is applied right after mount. */
const PRERENDER_CURRENCY: Currency = "INR";

let lookup: Promise<Currency> | null = null;

function cached(): Currency | null {
  try {
    const v = sessionStorage.getItem(CACHE_KEY);
    return v === "INR" || v === "USD" ? v : null;
  } catch {
    return null;
  }
}

function fetchCurrency(): Promise<Currency> {
  if (lookup) return lookup;
  lookup = (async () => {
    try { localStorage.removeItem(OLD_MANUAL_KEY); } catch { /* storage unavailable */ }
    const hit = cached();
    if (hit) return hit;
    let currency = detectCurrency();
    try {
      const url = import.meta.env.VITE_SUPABASE_URL;
      if (url) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 2500);
        const res = await fetch(`${url}/functions/v1/geo`, { signal: ctrl.signal });
        clearTimeout(t);
        const data = await res.json();
        if (data?.currency === "INR" || data?.currency === "USD") currency = data.currency;
      }
    } catch { /* offline or slow: keep the timezone guess */ }
    try { sessionStorage.setItem(CACHE_KEY, currency); } catch { /* storage unavailable */ }
    return currency;
  })();
  return lookup;
}

export function useCurrency() {
  const [currency, setCurrency] = useState<Currency>(PRERENDER_CURRENCY);

  useEffect(() => {
    let alive = true;
    // Show the best guess at once, then settle on what the server says.
    const quick = cached() ?? detectCurrency();
    if (quick !== PRERENDER_CURRENCY) setCurrency(quick);
    fetchCurrency().then((c) => { if (alive) setCurrency(c); });
    return () => { alive = false; };
  }, []);

  const pricing: PricingTable = getPricing(currency);
  return { currency, pricing };
}

/** For tests: forget the cached lookup. */
export function __resetCurrencyLookup() {
  lookup = null;
}
