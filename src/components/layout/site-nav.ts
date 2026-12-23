// Every link in the site header and footer, in one place. src/components/layout/links.test.ts
// checks each one (and every other internal link in the code) resolves to a real route.
import {
  BarChart3, Building2, FileText, Mic, Sparkles, Trophy, Wrench, type LucideIcon,
} from "lucide-react";

export interface NavLinkItem {
  href: string;
  label: string;
  /** Other paths that should highlight this item (e.g. the voice interview under "Interview"). */
  alsoActive?: string[];
}

/** Header links for visitors who aren't signed in. */
export const PUBLIC_NAV: NavLinkItem[] = [
  { href: "/ats-checker", label: "ATS Checker" },
  { href: "/build-resume", label: "Resume Builder" },
  { href: "/voice-interview", label: "AI Interview" },
  { href: "/linkedin-profile-makeover", label: "Makeover" },
  { href: "/college-placement", label: "For Colleges" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
];

/** Header links once signed in. */
export const APP_NAV: NavLinkItem[] = [
  { href: "/dashboard", label: "Dashboard", alsoActive: ["/analysis/", "/fix/"] },
  { href: "/studio", label: "Studio" },
  { href: "/build-resume", label: "Builder" },
  { href: "/voice-interview", label: "Interview" },
];

/** Secondary links in the signed-in account menu. */
export const ACCOUNT_NAV: NavLinkItem[] = [
  { href: "/pricing", label: "Plans & pricing" },
  { href: "/services", label: "Done-for-you orders" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/account", label: "Account & privacy" },
];

export const FOOTER_COLUMNS: { title: string; links: NavLinkItem[] }[] = [
  {
    title: "Free checkers",
    links: [
      { href: "/resume-checker", label: "Resume checker" },
      { href: "/cv-checker", label: "CV checker" },
      { href: "/resume-checker/software-engineer", label: "Software engineer resume" },
      { href: "/resume-checker/data-analyst", label: "Data analyst resume" },
      { href: "/resume-checker/nurse", label: "Nursing resume" },
      { href: "/resume-checker/student", label: "Student & fresher resume" },
    ],
  },
  {
    title: "Product",
    links: [
      { href: "/ats-checker", label: "ATS Score Checker" },
      { href: "/resume-job-match", label: "Resume and job match" },
      { href: "/build-resume", label: "Resume Builder" },
      { href: "/studio", label: "Resume Studio" },
      { href: "/voice-interview", label: "AI Voice Interview" },
      { href: "/linkedin-profile-makeover", label: "LinkedIn makeover" },
      { href: "/naukri-profile-optimization", label: "Naukri optimization" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/blog/ats-friendly-resume-format", label: "ATS resume format" },
      { href: "/blog/fresher-resume-guide", label: "Resume for freshers" },
      { href: "/blog/us-resume-format", label: "US resume format" },
      { href: "/blog/uk-cv-format", label: "UK CV format" },
      { href: "/blog/uae-cv-format", label: "UAE & Gulf CV format" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/college-placement", label: "For Colleges" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/refund-policy", label: "Refund policy" },
    ],
  },
];

export interface Feature {
  href: string;
  title: string;
  desc: string;
  cta: string;
  icon: LucideIcon;
  /** Needs an account (signed-out visitors go to sign-in first, then straight here). */
  signIn?: boolean;
}

/** One entry per product feature, shown on the home page. */
export const FEATURES: Feature[] = [
  { href: "/ats-checker", icon: BarChart3, title: "ATS score check", cta: "Check my resume",
    desc: "Upload a PDF and see what applicant tracking systems read, the keywords you're missing and what to fix. Free score with no sign-up, full report with a free account." },
  { href: "/ats-checker", icon: Wrench, title: "AI resume fix", cta: "Start with a free check",
    desc: "After your score, one click rewrites your resume for the job, keeping your facts. Download it as an ATS-friendly PDF." },
  { href: "/build-resume", icon: FileText, title: "Resume builder", cta: "Build a resume", signIn: true,
    desc: "No resume yet? Fill in your details step by step and pick from 15 templates, including one-column ATS layouts." },
  { href: "/studio", icon: Sparkles, title: "Resume Studio", cta: "Open Studio", signIn: true,
    desc: "Edit your resume by chatting with AI: tailor it to a job description, tighten bullets and see changes live." },
  { href: "/voice-interview", icon: Mic, title: "AI voice interview", cta: "Start practising", signIn: true,
    desc: "A spoken interview for your role: the AI interviewer asks questions out loud, listens to your answers, then gives you a scored report." },
  { href: "/leaderboard", icon: Trophy, title: "Leaderboard", cta: "See the leaderboard",
    desc: "Opt in to share your ATS score and see how it compares with others on HiResume." },
  { href: "/college-placement", icon: Building2, title: "For colleges", cta: "For placement offices",
    desc: "Placement offices can invite students, run practice interviews at scale and track readiness on one dashboard." },
];
