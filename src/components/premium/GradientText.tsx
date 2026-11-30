import { ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "span" | "p";
  /** Ignored: the paper theme sets headings in ink, not gradients. */
  gradient?: string;
  animate?: boolean;
}

/** Heading in the paper theme's display serif. (Formerly a violet-cyan gradient.) */
export function GradientText({ children, className = "", as: Tag = "h1" }: Props) {
  const display = Tag === "span" || Tag === "p" ? "" : "font-display tracking-tight";
  return <Tag className={`${display} text-foreground ${className}`}>{children}</Tag>;
}
