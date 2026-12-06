import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="rgb(var(--violet-hover))" />
      <path d="M21.5 10.8A7.4 7.4 0 1 0 21.5 21.2" fill="none" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22.2 11.2l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="#F8FAFC" />
    </svg>
  );
}

export function Brand({ collapsed, href = "/dashboard" }: { collapsed?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-md" aria-label="Creatify home">
      <BrandMark />
      {!collapsed && <span className="font-display text-[1.25rem] font-semibold tracking-tight">Creatify</span>}
    </Link>
  );
}
