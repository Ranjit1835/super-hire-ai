// schema.org builders shared by public pages. Only describe what the page visibly shows —
// no ratings or reviews unless they are real and displayed.
import { PRICING } from "@/config/pricing";

export const SITE_URL = "https://hiresume.in";

const price = (currency: "INR" | "USD", key: "RESUME_FIX" | "PRO_MONTH" | "INTERVIEW_PACK_5") =>
  (PRICING[currency][key].amount / 100).toFixed(2);

/** The product and what it costs, in both currencies we sell in (matches /pricing). */
export function softwareApplicationJsonLd() {
  const offers = (["USD", "INR"] as const).flatMap((c) => [
    { "@type": "Offer", name: "ATS resume check", price: "0", priceCurrency: c },
    { "@type": "Offer", name: "Resume Fix", price: price(c, "RESUME_FIX"), priceCurrency: c },
    { "@type": "Offer", name: "Pro (30 days)", price: price(c, "PRO_MONTH"), priceCurrency: c },
    { "@type": "Offer", name: "Mock interviews (5)", price: price(c, "INTERVIEW_PACK_5"), priceCurrency: c },
  ]);
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "HiResume",
    operatingSystem: "Web",
    applicationCategory: "BusinessApplication",
    url: `${SITE_URL}/`,
    description:
      "Free AI resume and CV checker: ATS score, the lines that cost you interviews quoted back to you, missing keywords for your target role and a bullet rewritten. Then fix the whole resume and practise interviews by voice.",
    featureList: [
      "Free ATS resume and CV score",
      "Missing keywords for your target role",
      "Line-by-line resume feedback with quotes",
      "AI resume rewrite without invented numbers",
      "ATS-friendly resume templates",
      "AI voice mock interviews",
    ],
    offers,
  };
}

/** A done-for-you service page. Offers match the price the page and checkout show. */
export function serviceJsonLd(s: { name: string; description: string; path: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.name,
    description: s.description,
    url: `${SITE_URL}${s.path}`,
    provider: { "@type": "Organization", name: "HiResume", url: `${SITE_URL}/` },
    offers: (["USD", "INR"] as const).map((c) => ({
      "@type": "Offer", price: (PRICING[c].PROFILE_OPTIMIZATION.amount / 100).toFixed(2), priceCurrency: c,
    })),
  };
}

export interface ArticleMeta {
  slug: string;
  title: string;
  description: string;
  published: string; // YYYY-MM-DD
  updated: string;
}

export function articleJsonLd(a: ArticleMeta) {
  const url = `${SITE_URL}/blog/${a.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    datePublished: a.published,
    dateModified: a.updated,
    mainEntityOfPage: url,
    url,
    image: `${SITE_URL}/og-image.png`,
    inLanguage: "en",
    author: { "@type": "Organization", name: "HiResume Editorial Team", url: `${SITE_URL}/about` },
    publisher: { "@type": "Organization", name: "HiResume", logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.svg` } },
  };
}
