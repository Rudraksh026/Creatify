"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LinkIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { ApiError, applyFieldErrors } from "@/lib/api";
import { authService } from "@/services/auth";
import { PasswordField, PasswordStrength } from "./password-field";
import { resetSchema, type ResetValues } from "./schemas";

export function ResetForm() {
  const token = useSearchParams().get("token");
  const { toast } = useToast();
  const router = useRouter();
  const [banner, setBanner] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({ resolver: zodResolver(resetSchema), defaultValues: { password: "", confirm: "" }, mode: "onBlur" });

  if (!token || expired) {
    return (
      <EmptyState
        icon={LinkIcon}
        title="This reset link is not valid"
        description="It may have expired or already been used. Request a new link to continue."
        action={<ButtonLink href="/forgot-password">Request a new link</ButtonLink>}
      />
    );
  }

  const onSubmit = async (v: ResetValues) => {
    setBanner(null);
    try {
      await authService.resetPassword({ token, password: v.password, confirmPassword: v.confirm });
      toast({ title: "Password updated", description: "Sign in with your new password." });
      router.push("/login");
    } catch (err) {
      if (err instanceof ApiError && err.code === "INVALID_RESET_TOKEN") setExpired(true);
      else setBanner(applyFieldErrors(err, setError, { confirmPassword: "confirm" }));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1">Set a new password</h1>
        <p className="mt-1 text-body text-ink-muted">Choose a strong password you have not used before.</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-2">
          <PasswordField label="New password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
          <PasswordStrength value={watch("password")} />
        </div>
        <PasswordField label="Confirm new password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
        {banner && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
            {banner}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Set new password
        </Button>
      </form>
      <p className="text-center text-small text-ink-muted">
        <Link href="/login" className="font-semibold text-brand-soft hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
