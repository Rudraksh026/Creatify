"use client";

import { cn } from "@/lib/utils";

interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid auto-cols-fr grid-flow-col gap-1 rounded-md border border-line bg-panel p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-[6px] px-2 py-1.5 text-center text-small font-semibold transition-colors duration-fast",
              active ? "bg-brand-hover text-ink" : "text-ink-soft hover:bg-elevated hover:text-ink",
            )}
          >
            <span className="block">{o.label}</span>
            {o.hint && <span className={cn("block text-caption font-normal", active ? "text-ink/80" : "text-ink-muted")}>{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}
