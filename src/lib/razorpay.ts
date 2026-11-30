// Loads Razorpay Checkout once. Shared by the signed-in and guest payment dialogs.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Window { Razorpay: any }
}

export async function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load payment gateway."));
    document.head.appendChild(s);
  });
}

const GUEST_FIXES_KEY = "hiresume_guest_fixes";

/** Remember guest purchases on this device, so "My fixed resume" can be found again without the link. */
export function rememberGuestFix(token: string) {
  try {
    const list: string[] = JSON.parse(localStorage.getItem(GUEST_FIXES_KEY) || "[]");
    if (!list.includes(token)) localStorage.setItem(GUEST_FIXES_KEY, JSON.stringify([token, ...list].slice(0, 10)));
  } catch { /* storage unavailable */ }
}
