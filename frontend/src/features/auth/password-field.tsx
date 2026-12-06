"use client";

import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const PasswordField = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label?: string; error?: string; hint?: string }>(
  function PasswordField(props, ref) {
    const [show, setShow] = useState(false);
    return (
      <Input
        ref={ref}
        type={show ? "text" : "password"}
        rightElement={
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            className="rounded p-1.5 text-ink-muted hover:text-ink"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        }
        {...props}
      />
    );
  },
);

export function scorePassword(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) s++;
  return pw ? Math.max(1, s) : 0;
}

const LEVELS = ["", "Weak", "Fair", "Good", "Strong"];
const COLORS = ["", "bg-danger", "bg-warning", "bg-brand-soft", "bg-success"];

export function PasswordStrength({ value }: { value: string }) {
  const score = scorePassword(value);
  return (
    <div aria-live="polite" className="space-y-1.5">
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full bg-elevated transition-colors duration-base", i <= score && COLORS[score])} />
        ))}
      </div>
      <p className="text-caption text-ink-muted">{score ? `Password strength: ${LEVELS[score]}` : "Use 8 or more characters with upper case, lower case, and a number."}</p>
    </div>
  );
}
