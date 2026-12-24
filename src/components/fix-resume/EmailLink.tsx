// Sends the buyer their fix link again, to the email they gave at checkout.
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function EmailLink({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [message, setMessage] = useState("");

  const send = async () => {
    setState("busy");
    setMessage("");
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fix-link-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ guestToken: token }),
      });
      const data = await res.json().catch(() => ({}));
      setMessage(res.ok ? `Sent to ${data.sentTo}. Check spam if you don't see it.` : data.error || "We couldn't send the email. Please try again.");
      setState(res.ok ? "sent" : "idle");
    } catch {
      setMessage("Connection problem. Check your internet and try again.");
      setState("idle");
    }
  };

  return (
    <div>
      {state !== "sent" && (
        <Button variant="outline" size="sm" onClick={send} disabled={state === "busy"}>
          {state === "busy" ? "Sending…" : "Email me this link"}
        </Button>
      )}
      {message && <p role="status" className="mt-1 text-sm text-foreground">{message}</p>}
    </div>
  );
}
