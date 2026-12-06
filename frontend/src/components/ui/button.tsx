"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "danger-solid";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  // Filled buttons use the darker violet (#7C3AED) so white text keeps readable contrast.
  primary: "bg-brand-hover text-ink hover:bg-brand-deep active:bg-brand-deep",
  secondary: "border border-line bg-transparent text-ink hover:bg-elevated",
  ghost: "text-ink-soft hover:bg-elevated hover:text-ink",
  danger: "border border-danger/50 text-danger hover:bg-danger/10",
  "danger-solid": "bg-danger text-canvas hover:bg-danger/90",
};
const sizes: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-small",
  md: "h-10 gap-2 px-4 text-[14px]",
  lg: "h-12 gap-2 px-6 text-body",
};

export interface ButtonStyleProps {
  variant?: Variant;
  size?: Size;
  className?: string;
}

export function buttonClass({ variant = "primary", size = "md", className }: ButtonStyleProps) {
  return cn(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-semibold transition-colors duration-fast disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleProps {
  loading?: boolean;
  leftIcon?: ReactNode;
}

export function Button({ variant, size, className, loading, leftIcon, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, className })}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : leftIcon}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant,
  size,
  className,
  leftIcon,
  children,
}: ButtonStyleProps & { href: string; leftIcon?: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass({ variant, size, className })}>
      {leftIcon}
      {children}
    </Link>
  );
}
