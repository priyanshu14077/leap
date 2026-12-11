import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "md" | "sm";

const base =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-button font-medium text-ui " +
  "transition-[background-color,border-color,color,transform] duration-[120ms] ease-out " +
  "active:scale-[0.98] motion-reduce:active:scale-100 " +
  "focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-45";

const variants: Record<ButtonVariant, string> = {
  // --accent-strong fill: #FAFBF5 on --accent fails AA (see globals.css).
  primary: "bg-accent-strong text-on-accent hover:bg-accent-deep",
  secondary: "border border-hairline bg-surface-raised text-ink hover:border-hairline-strong",
  ghost: "border border-transparent bg-transparent text-ink hover:border-hairline",
  destructive: "bg-terracotta text-on-accent hover:bg-terracotta-ink",
};

const sizes: Record<ButtonSize, string> = {
  md: "h-9 px-4",
  sm: "h-7 px-3 text-meta",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}
