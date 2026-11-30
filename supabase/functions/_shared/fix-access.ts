// Who may generate a Resume Fix. Same rule as check-fix-access (which the UI asks first), enforced
// again where the AI is actually called, so the paywall can't be skipped by calling fix-resume directly.

interface ProfileAccess {
  plan_type?: string | null;
  plan_expiry_date?: string | null;
  early_bird_active?: boolean | null;
  early_bird_expiry_date?: string | null;
}

const future = (d?: string | null, now = new Date()) => !!d && new Date(d) > now;

export function userCanFix(profile: ProfileAccess | null | undefined, analysis: { is_paid_fix_unlocked?: boolean | null } | null | undefined, now = new Date()): boolean {
  if (!analysis) return false;
  if (analysis.is_paid_fix_unlocked) return true;
  if (profile?.plan_type === "UNLIMITED" && future(profile.plan_expiry_date, now)) return true;
  if (profile?.early_bird_active && future(profile.early_bird_expiry_date, now)) return true;
  return false;
}
