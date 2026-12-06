import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const pos = {
  right: "left-full top-1/2 ml-2 -translate-y-1/2",
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
};

/** CSS-only tooltip. Appears on hover and on keyboard focus of the wrapped control. */
export function Tooltip({ label, side = "top", children, className }: { label: string; side?: keyof typeof pos; children: ReactNode; className?: string }) {
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-40 whitespace-nowrap rounded-md border border-line bg-elevated px-2 py-1 text-caption text-ink opacity-0 shadow-menu transition-opacity duration-fast group-hover/tip:opacity-100 group-focus-within/tip:opacity-100",
          pos[side],
        )}
      >
        {label}
      </span>
    </span>
  );
}
