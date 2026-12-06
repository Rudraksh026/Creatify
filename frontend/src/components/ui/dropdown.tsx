"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  href?: string;
  onSelect?: () => void;
  danger?: boolean;
  separatorBefore?: boolean;
}

export function Dropdown({
  trigger,
  items,
  align = "right",
  label,
  header,
  triggerClassName,
}: {
  trigger: ReactNode;
  items: MenuItem[];
  align?: "left" | "right";
  label: string;
  header?: ReactNode;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const itemClass = (danger?: boolean) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-small transition-colors hover:bg-card",
      danger ? "text-danger" : "text-ink-soft hover:text-ink",
    );

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className={cn("absolute z-40 mt-2 min-w-[200px] rounded-lg border border-line bg-elevated p-1.5 shadow-menu", align === "right" ? "right-0" : "left-0")}
          >
            {header}
            {items.map((it) => {
              const Icon = it.icon;
              const inner = (
                <>
                  {Icon && <Icon className="h-4 w-4" aria-hidden />}
                  {it.label}
                </>
              );
              return (
                <div key={it.label}>
                  {it.separatorBefore && <div className="my-1 h-px bg-line" role="separator" />}
                  {it.href ? (
                    <Link role="menuitem" href={it.href} className={itemClass(it.danger)} onClick={() => setOpen(false)}>
                      {inner}
                    </Link>
                  ) : (
                    <button
                      role="menuitem"
                      type="button"
                      className={itemClass(it.danger)}
                      onClick={() => {
                        setOpen(false);
                        it.onSelect?.();
                      }}
                    >
                      {inner}
                    </button>
                  )}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
