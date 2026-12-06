"use client";

import { forwardRef, useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Field, inputBase } from "./input";

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, Props>(function Textarea(
  { label, hint, error, required, className, id, maxLength, value, ...rest },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const length = typeof value === "string" ? value.length : undefined;
  return (
    <Field id={fieldId} label={label} hint={hint} error={error} required={required}>
      <textarea
        ref={ref}
        id={fieldId}
        value={value}
        maxLength={maxLength}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={cn(inputBase, "min-h-[96px] resize-y py-2.5", error ? "border-danger" : "border-line hover:border-ink-muted/60", className)}
        {...rest}
      />
      {maxLength && length !== undefined && (
        <p className="text-right text-caption text-ink-muted" aria-live="polite">
          {length} / {maxLength}
        </p>
      )}
    </Field>
  );
});
