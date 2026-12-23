import { Link } from "react-router-dom";

/** Under every pay button: the rules, and that there's a way to reach us. */
export function PolicyNote() {
  return (
    <p className="text-xs text-muted-foreground text-center">
      <Link className="underline underline-offset-2" to="/refund-policy" target="_blank">Refund policy</Link>
      {" · "}<Link className="underline underline-offset-2" to="/terms" target="_blank">Terms</Link>
      {" · "}<Link className="underline underline-offset-2" to="/contact" target="_blank">Contact us</Link>
    </p>
  );
}
