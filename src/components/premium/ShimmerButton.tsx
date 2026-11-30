import { ReactNode } from "react";

interface Props {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "accent";
}

/** Main call-to-action button: solid ink on paper (accent = the red pen). */
export function ShimmerButton({ children, onClick, className = "", size = "md", variant = "primary" }: Props) {
  const sizeClass = {
    sm: "px-4 min-h-[40px] text-sm",
    md: "px-6 min-h-[48px] text-base",
    lg: "px-8 min-h-[56px] text-lg",
  }[size];
  const color = variant === "primary"
    ? "bg-foreground text-background hover:bg-foreground/90"
    : "bg-primary text-primary-foreground hover:bg-primary/90";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors ${sizeClass} ${color} ${className}`}
    >
      {children}
    </button>
  );
}
