"use client";

import { cn } from "@/lib/utils";

export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-body font-semibold">{label}</p>
        {description && <p className="text-small text-ink-muted">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors duration-base", checked ? "bg-brand-hover" : "bg-elevated")}
      >
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-ink transition-all duration-base", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </div>
  );
}
