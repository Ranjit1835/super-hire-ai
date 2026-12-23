// The email a guest buyer gets once their Resume Fix is paid: the link is their only way back to it.
import { sendMail, type Mail } from "./mailer.ts";

const SITE = "https://hiresume.in";

export function guestFixMail(to: string, token: string): Mail {
  const link = `${SITE}/fix/guest/${token}`;
  const text = `Hi,\n\nThank you for buying a Resume Fix. Your fixed resume is here:\n${link}\n\n` +
    `The link works for 90 days. Open it to edit your resume and download it as PDF or Word. Anyone with the link can open it, so keep it to yourself.\n\n` +
    `Lines with [brackets] need your own number. Fill those in before you apply.\n\n` +
    `If anything looks wrong, reply to this email or write to support@hiresume.in. We'd also like to hear if it helped.\n\nHiResume\n${SITE}`;
  const html = `<p>Hi,</p><p>Thank you for buying a Resume Fix. Your fixed resume is ready.</p><p><a href="${link}">Open my fixed resume</a></p>` +
    `<p>The link works for 90 days. Open it to edit your resume and download it as PDF or Word. Anyone with the link can open it, so keep it to yourself.</p>` +
    `<p>Lines with [brackets] need your own number. Fill those in before you apply.</p>` +
    `<p>If anything looks wrong, reply to this email or write to <a href="mailto:support@hiresume.in">support@hiresume.in</a>. We'd also like to hear if it helped.</p>` +
    `<p>HiResume<br><a href="${SITE}">hiresume.in</a></p>`;
  return { to, subject: "Your fixed resume from HiResume", html, text };
}

/** Never blocks delivery: the purchase is already unlocked, so a failure is only logged. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function mailGuestFix(admin: any, payment: { id: string; guest_analysis_id?: string | null; guest_email?: string | null }): Promise<void> {
  try {
    if (!payment.guest_email || !payment.guest_analysis_id) return;
    const { data } = await admin.from("guest_analyses").select("session_token").eq("id", payment.guest_analysis_id).maybeSingle();
    if (!data?.session_token) return;
    const { sent, error } = await sendMail(guestFixMail(payment.guest_email, data.session_token));
    console.log(`[FIX MAIL] payment=${payment.id} sent=${sent}${error ? ` error=${error}` : ""}`);
  } catch (e) {
    console.error(`[FIX MAIL] payment=${payment.id} failed:`, e);
  }
}
