// Public, indexable pages. Each is pre-rendered to static HTML at build time and listed in
// sitemap.xml. Everything else is served the app shell, which carries noindex.
import { ARTICLES } from "@/content/blog";
import { ROLE_PAGES } from "@/content/seo/roles";
import { SERVICE_PAGES } from "@/content/seo/services";

export interface PublicRoute {
  path: string;
  priority: number;
  changefreq: "daily" | "weekly" | "monthly";
  lastmod?: string;
}

export const PRERENDER_ROUTES: PublicRoute[] = [
  { path: "/", priority: 1.0, changefreq: "weekly" },
  { path: "/ats-checker", priority: 0.9, changefreq: "weekly" },
  { path: "/resume-checker", priority: 0.9, changefreq: "weekly" },
  { path: "/cv-checker", priority: 0.9, changefreq: "weekly" },
  { path: "/resume-job-match", priority: 0.9, changefreq: "weekly" },
  ...ROLE_PAGES.map((r) => ({ path: `/resume-checker/${r.slug}`, priority: 0.8, changefreq: "monthly" as const })),
  ...SERVICE_PAGES.map((s) => ({ path: s.path, priority: 0.9, changefreq: "monthly" as const })),
  { path: "/pricing", priority: 0.8, changefreq: "monthly" },
  { path: "/college-placement", priority: 0.8, changefreq: "monthly" },
  { path: "/blog", priority: 0.8, changefreq: "weekly" },
  { path: "/about", priority: 0.5, changefreq: "monthly" },
  { path: "/contact", priority: 0.4, changefreq: "monthly" },
  { path: "/privacy", priority: 0.3, changefreq: "monthly" },
  { path: "/terms", priority: 0.3, changefreq: "monthly" },
  { path: "/refund-policy", priority: 0.3, changefreq: "monthly" },
  ...ARTICLES.map((a) => ({ path: `/blog/${a.slug}`, priority: 0.7, changefreq: "monthly" as const, lastmod: a.updated })),
];
