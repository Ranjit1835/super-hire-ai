// Which pages use the recruiter's-desk ("paper") theme: every consumer page. Institution and company
// portals (B2B) and the super-admin screens keep their own dark look.
const B2B_PREFIXES = [
  "/c", "/co", "/org", "/invite", "/test", "/learn", "/assess", "/interview", "/proctor", "/portal",
  "/share", "/t", "/__b2b", "/dev",
  "/admin/orgs", "/admin/usage", "/admin/costs", "/admin/enquiries",
];

export function isPaperPath(pathname: string): boolean {
  return !B2B_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Put the whole document in the right theme for this path. Done on the root elements (not a page
 *  wrapper) so dialogs, sheets and toasts, which render into <body>, match the page under them. */
export function applyThemeForPath(pathname: string) {
  const paper = isPaperPath(pathname);
  document.documentElement.classList.toggle("dark", !paper);
  document.body.classList.toggle("theme-paper", paper);
}
