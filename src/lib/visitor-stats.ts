// Cookieless visitor counts (Vercel Web Analytics): which pages are read and where readers come from.
// Links to a report, a fix or a Studio file contain a token that opens it, so those paths are cut down
// to their pattern before anything is sent. College and company portals are never counted.
import { inject, track, type BeforeSendEvent } from "@vercel/analytics";
import { isPaperPath } from "@/lib/paper-routes";

const PRIVATE_PATHS: [RegExp, string][] = [
  [/^\/analysis\/guest\/.+/, "/analysis/guest/[token]"],
  [/^\/analysis\/.+/, "/analysis/[id]"],
  [/^\/fix\/guest\/.+/, "/fix/guest/[token]"],
  [/^\/fix\/.+/, "/fix/[id]"],
  [/^\/studio\/.+/, "/studio/[id]"],
];

/** The address we report for a page, or null for pages we don't count. Only utm_ tags survive the query string. */
export function reportedUrl(raw: string): string | null {
  const url = new URL(raw);
  if (!isPaperPath(url.pathname) || url.pathname.startsWith("/admin")) return null;
  const match = PRIVATE_PATHS.find(([re]) => re.test(url.pathname));
  const tags = new URLSearchParams([...url.searchParams].filter(([k]) => k.startsWith("utm_"))).toString();
  return `${url.origin}${match ? match[1] : url.pathname}${tags ? `?${tags}` : ""}`;
}

const enabled = import.meta.env.MODE === "production" && typeof window !== "undefined";

export function startVisitorStats() {
  if (!enabled) return;
  inject({
    beforeSend: (event: BeforeSendEvent) => {
      const url = reportedUrl(event.url);
      return url ? { ...event, url } : null;
    },
  });
}

export type FunnelStep = "fix_clicked" | "checkout_opened" | "whatsapp_clicked" | "job_compared";

/** A step towards buying. `place` is where on the site it happened, never anything about the person. */
export function countStep(step: FunnelStep, place: string) {
  if (enabled) track(step, { place });
}
