"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { applyFieldErrors } from "@/lib/api";
import { authService } from "@/services/auth";
import { forgotSchema, type ForgotValues } from "./schemas";

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" }, mode: "onBlur" });

  const onSubmit = async (v: ForgotValues) => {
    setBanner(null);
    try {
      await authService.forgotPassword(v.email);
      setSent(true);
    } catch (err) {
      setBanner(applyFieldErrors(err, setError));
    }
  };

  return (
    <div className="space-y-6">
      <Link href="/login" className="inline-flex items-center gap-1.5 text-small font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to sign in
      </Link>
      <div>
        <h1 className="text-h1">Reset your password</h1>
        <p className="mt-1 text-body text-ink-muted">Enter your email and we will send a reset link.</p>
      </div>
      {sent ? (
        <div role="status" className="rounded-lg border border-line bg-card p-5">
          <MailCheck className="mb-3 h-6 w-6 text-success" aria-hidden />
          <p className="font-semibold">If an account exists, a reset link is on its way.</p>
          <p className="mt-1 text-small text-ink-muted">The link works for 15 minutes. Check your spam folder if you do not see it.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input label="Email" type="email" autoComplete="email" leftIcon={<Mail className="h-4 w-4" />} placeholder="you@company.com" error={errors.email?.message} {...register("email")} />
          {banner && (
            <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
              {banner}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
    </div>
  );
}
