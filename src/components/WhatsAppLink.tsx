import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/config/contact";
import { countStep } from "@/lib/visitor-stats";

/** Opens a WhatsApp chat with us, first message typed. `place` says where on the site it was pressed. */
export function WhatsAppLink({ message, place, children, className = "" }: { message: string; place: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => countStep("whatsapp_clicked", place)}
      className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-md font-semibold transition-colors ${className}`}
    >
      <MessageCircle className="h-5 w-5 shrink-0" aria-hidden /> {children}
    </a>
  );
}
