// The one place for how customers reach us. The WhatsApp number is the business number (owner, 2026-12-23).
export const WHATSAPP_DISPLAY = "+91 95563 09349";
const WHATSAPP_NUMBER = "919556309349";

/** A WhatsApp chat link with the first message already typed. */
export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
