import { motion, HTMLMotionProps } from "framer-motion";
import { forwardRef, ReactNode } from "react";

interface Props extends Omit<HTMLMotionProps<"div">, "children"> {
  children: ReactNode;
  className?: string;
  hoverLift?: boolean;
  /** Ignored in the paper theme. */
  glowColor?: string;
}

/** Card on the paper theme: white sheet, hairline border. (Formerly glassmorphism.) */
export const GlassCard = forwardRef<HTMLDivElement, Props>(
  ({ children, className = "", hoverLift = true, glowColor: _glow, ...rest }, ref) => (
    <motion.div
      ref={ref}
      className={`rounded-lg border border-border bg-card shadow-sm transition-shadow ${hoverLift ? "hover:shadow-md" : ""} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  ),
);
GlassCard.displayName = "GlassCard";
