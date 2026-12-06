"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { cn, uid } from "@/lib/utils";

type Tone = "success" | "error" | "info";
interface Toast {
  id: string;
  title: string;
  description?: string;
  tone: Tone;
}
interface Ctx {
  toast: (t: { title: string; description?: string; tone?: Tone }) => void;
}

const ToastContext = createContext<Ctx | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

const icons = { success: CheckCircle2, error: AlertTriangle, info: Info };
const colors = { success: "text-success", error: "text-danger", info: "text-brand-soft" };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const toast = useCallback<Ctx["toast"]>(
    ({ title, description, tone = "success" }) => {
      const id = uid("t");
      setItems((l) => [...l.slice(-3), { id, title, description, tone }]);
      setTimeout(() => dismiss(id), tone === "error" ? 8000 : 5000);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,360px)] flex-col gap-2">
        <AnimatePresence initial={false}>
          {items.map((t) => {
            const Icon = icons[t.tone];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-auto flex gap-3 rounded-lg border border-line bg-elevated p-3.5 shadow-menu"
              >
                <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", colors[t.tone])} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-small font-semibold">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-small text-ink-muted">{t.description}</p>}
                </div>
                <button onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="self-start rounded p-1 text-ink-muted hover:text-ink">
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
