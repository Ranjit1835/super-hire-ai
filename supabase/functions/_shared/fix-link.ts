// "Email me this link" on a paid fix. It only ever goes to the address given at checkout, so the
// button can't be used to mail strangers.
export const LINK_EMAILS_PER_DAY = 3;

export const maskEmail = (e: string) => e.replace(/^(.{1,2}).*(@.*)$/, "$1***$2");

/** The next count for today, or null when today's emails are used up. */
export function nextLinkEmail(row: { link_email_day: string | null; link_email_count: number }, today: string): number | null {
  const used = row.link_email_day === today ? row.link_email_count : 0;
  return used >= LINK_EMAILS_PER_DAY ? null : used + 1;
}
